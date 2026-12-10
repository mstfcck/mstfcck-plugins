// The wolfpack band: rows above the prompt with everything wolfpack knows about
// this session. The board (what waits for the Brain, blockers, tools, feedback,
// the features in work), the lead thread (model, cost, context) and each agent
// (role, model, task, tokens, cost, time). It reads the engine's own figures and
// asks the docs checker for the board (`check_docs.py --board`), which reads the
// documents at that moment. So it sends nothing to a model and costs no tokens.
import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { BandAgent, BandBoard, BandItem, BandView } from '../types'
import { tableSvg, tilesSvg } from './band-svg'
import type { Column, Tile, Tone } from './band-svg'

const agents = atom({ plugin: 'wolfpack', key: 'agents' } as const, [])
const isHidden = atom({ plugin: 'wolfpack', key: 'isHidden' } as const, false)
const lead = atom({ plugin: 'wolfpack', key: 'lead' } as const, { model: '', usd: 0, context: 0 })
const board = atom({ plugin: 'wolfpack', key: 'board' } as const, null)
const version = atom({ plugin: 'wolfpack', key: 'version' } as const, '')
// Module state resets when the module loads again, so it always belongs to the code that runs.
let loaded: string | undefined
const view = atom({ plugin: 'wolfpack', key: 'view' } as const, { tab: 'board', isCompact: false, page: 0, list: '' })
// The document the Brain opened from a list, shown in a pane.
const doc = atom({ plugin: 'wolfpack', key: 'doc' } as const, null)

const COMMAND = 'wolfpack-band'
const PANE = 'wolfpack-document'
const RUNNING = ['pending', 'running', 'waiting']
const SEP = '  ·  '
const TABS = ['board', 'agents', 'features', 'feedback'] as const
const LABELS = { board: 'Board', agents: 'Agents', features: 'Features', feedback: 'Feedback' } as const
// The lists behind the board's figures. A figure opens the documents it counts.
const LISTS = ['waiting', 'blockers', 'flags', 'tools'] as const
const LIST_LABELS = { waiting: 'Waits for you', blockers: 'Blockers', flags: 'Flags', tools: 'Tools not ready' } as const
// The plugin's own repository. Feedback about wolfpack itself goes to its issues.
const REPO = 'https://github.com/mstfcck/mstfcck-plugins'
const ISSUES = `${REPO}/issues/new`
// A feature that is further in the workflow comes first; an idea nobody works on comes last.
const STAGES = ['ready', 'verifying', 'building', 'designing', 'approved', 'evaluating', 'idea']
const stage = (status: string) => (STAGES.indexOf(status) + STAGES.length + 1) % (STAGES.length + 1)

const count = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n)
const money = (usd: number) => `$${usd.toFixed(2)}`
const short = (model: string) => model.replace(/^claude-/, '')
const span = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))

  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`
}

const tokensOf = (a: AgentInfo) =>
  a.usage?.length
    ? a.usage.reduce(
        (n, u) =>
          n + u.input_tokens + u.output_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens,
        0,
      )
    : a.tokenCount

// One agent of the engine's list as the band keeps it. A figure never goes down:
// the engine starts an agent's counts over in some cases, the band keeps the highest.
const merge = (old: BandAgent[], live: AgentInfo[], now: number): BandAgent[] => {
  const seen = new Map(old.map(a => [a.id, a]))

  for (const a of live) {
    const before = seen.get(a.id)
    const isRunning = RUNNING.includes(a.status)
    seen.set(a.id, {
      id: a.id,
      role: a.type.replace(/^wolfpack:/, ''),
      task: ((a.description || a.label).split('\n')[0] ?? '').slice(0, 60),
      status: a.status,
      model: short(a.model ?? before?.model ?? ''),
      tokens: Math.max(tokensOf(a), before?.tokens ?? 0),
      usd: Math.max(a.cost?.usd ?? 0, before?.usd ?? 0),
      startedAt: a.startTime,
      endedAt: isRunning ? 0 : before?.endedAt || now,
    })
  }

  // An agent the engine no longer lists has ended.
  const ids = new Set(live.map(a => a.id))

  return [...seen.values()]
    .map(a => (ids.has(a.id) || a.endedAt ? a : { ...a, status: 'completed', endedAt: now }))
    .slice(-50)
}

// The board as the checker prints it. The checker is the plugin's own file, so a project with an old copy gets the same figures.
async function readBoard($: EngineInterface, root: string, now: number): Promise<BandBoard | undefined> {
  const run = await $.process
    .run(['python3', `${$.plugin.root}/skills/docs-system/scripts/check_docs.py`, '--board', root], { cwd: root, timeoutMs: 20000 })
    .catch(() => undefined)

  if (!run || run.exitCode !== 0) {
    return undefined
  }
  const data = JSON.parse(run.stdout)

  return {
    at: now,
    errors: data.errors,
    // Why the project is not on this wolfpack: its version, or installed files that differ. Empty when it is.
    adapt:
      data.wolfpack.project !== data.wolfpack.plugin
        ? `the project is on wolfpack ${data.wolfpack.project || 'older than 0.29.0'}, start the adapter`
        : data.wolfpack.differs.length > 0
          ? `${data.wolfpack.differs.length} installed files differ from this wolfpack, start the adapter`
          : data.adaptation.archived > 0 && data.adaptation.status !== 'done'
            ? `adaptation open, ${data.adaptation.archived} archived files left`
            : '',
    waiting: data.waiting,
    blockers: data.blockers,
    flags: data.flags,
    tools: data.tools,
    entries: data.feedback,
    features: data.features,
  }
}

let timer: { cancel: () => void } | undefined
let ticks = 0

// Reads everything again. It never throws: the band must not stop the work.
async function refresh($: EngineInterface, withBoard: boolean): Promise<void> {
  try {
    const now = await $.clock.now()
    const live = await $.agent.list()
    const merged = merge(await read($, agents), live, now)
    await update($, agents, () => merged)

    const usage = await $.session.usage().catch(() => undefined)
    const model = await $.session.model().catch(() => '')
    const spentByAgents = merged.reduce((n, a) => n + a.usd, 0)
    await update($, lead, old => ({
      model: short(model) || old.model,
      usd: usage?.cost ? Math.max(0, usage.cost.usd - spentByAgents) : old.usd,
      context: usage?.context.percent ?? old.context,
    }))

    if (withBoard) {
      const root = (await $.session.repo().catch(() => null))?.root ?? (await $.session.cwd())

      // The version of the code that runs: read once, when this module loaded. A synced plugin's files change on disk when
      // a new zip is uploaded, but a running session keeps the code it loaded, so reading the file again would show a
      // version that does not run.
      loaded ??= String(JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).catch(() => '{}')).version ?? '')
      await update($, version, () => loaded ?? '')

      if (!(await $.fs.exists(`${root}/docs/_tools/check_docs.py`))) {
        await update($, board, () => null)
      } else {
        // No answer from the checker: the old figures stay, and their time shows how old they are.
        const found = await readBoard($, root, now)
        await update($, board, old => found ?? old)
      }
    }

    const isBusy = live.some(a => RUNNING.includes(a.status))

    if (isBusy && !timer) {
      // While an agent works, read the figures again every five seconds, and the board every thirty: agents change documents.
      timer = $.clock.every(5000, () => void refresh($, ++ticks % 6 === 0))
    } else if (!isBusy && timer) {
      timer.cancel()
      timer = undefined
    }
  } catch {
    // Nothing to show is better than a stopped turn.
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'Show or hide the wolfpack band above the prompt',
    })
    const started = await next(e)
    void refresh($, true)

    return started
  })

  on('command.run', { command: COMMAND }, async $ => {
    const hidden = !(await read($, isHidden))
    await update($, isHidden, () => hidden)

    return { text: hidden ? 'wolfpack band hidden.' : 'wolfpack band shown.' }
  })

  on('agent.spawn', async ($, e, next) => {
    const started = await next(e)
    void refresh($, false)

    return started
  })

  on('agent.report', async ($, e, next) => {
    const report = await next(e)
    await refresh($, true)

    return report
  })

  on('turn.complete', async ($, e, next) => {
    await refresh($, true)

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, agents)
    const state = await read($, board)

    if (e.props.hasSurvey || (await read($, isHidden))) {
      return next(e)
    }

    const { Box, Button, Link, Text } = $.ui.resolve(e)
    const now = await $.clock.now()
    const self = await read($, lead)
    const release = await read($, version)
    const look: BandView = (await read($, view)) || { tab: 'board', isCompact: false, page: 0, list: '' }
    const running = list.filter(a => !a.endedAt)
    const usd = list.reduce((n, a) => n + a.usd, 0)
    const features = [...(state?.features ?? [])].sort((a, b) => stage(a.status) - stage(b.status))
    // bodyColumns counts terminal cells. A graphical surface lays the row out itself.
    const width = e.surface === 'terminal' ? e.props.bodyColumns : undefined
    const warn = (n: number, tone: Tone): Tone => (n > 0 ? tone : undefined)

    const name = (
      <Box flexDirection="row" gap={1}>
        <Text color="suggestion">●</Text>
        <Link href={REPO} label={`Wolfpack${release ? ` ${release}` : ''}`} />
      </Box>
    )

    // No docs system and no agent: one line, so the Brain sees that wolfpack is loaded and what the session costs.
    if (state === null && list.length === 0) {
      return (
        <Box flexDirection="row" gap={2} width={width}>
          {name}
          <Text dimColor>no docs system in this folder</Text>
          <Text dimColor>{`lead ${money(self.usd)}`}</Text>
        </Box>
      )
    }

    const flip = () => update($, view, old => ({ ...old, isCompact: !old.isCompact }))

    if (look.isCompact || e.props.isCollapsed) {
      const cells: { key: string; text: string; tone?: Tone }[] = [
        ...(state
          ? [
              { key: 'waits', text: `waits for you ${state.waiting.length}`, tone: warn(state.waiting.length, 'warning') },
              { key: 'blockers', text: `blockers ${state.blockers.length}`, tone: warn(state.blockers.length, 'error') },
            ]
          : []),
        { key: 'lead', text: `lead ${money(self.usd)}` },
        ...(self.context ? [{ key: 'context', text: `context ${Math.round(self.context)}%` }] : []),
        { key: 'agents', text: `agents ${running.length} working`, tone: warn(running.length, 'suggestion') },
      ]

      return (
        <Box flexDirection="row" alignItems="center" gap={2} width={width}>
          {name}
          {cells.map(c => (
            <Text color={c.tone} dimColor={!c.tone}>
              {c.text}
            </Text>
          ))}
          <Box flexGrow={1} />
          <Button key="details" plain label="Details" onPress={flip} />
        </Box>
      )
    }

    const decide = (state?.waiting ?? []).filter(x => x.what.startsWith('decide')).length
    const tiles: Tile[] = [
      ...(state
        ? [
            {
              key: 'waits',
              label: 'waits for you',
              value: String(state.waiting.length),
              // The first word of an entry says what the Brain does: decide, approve or merge.
              sub: `${decide} decide${SEP}${state.waiting.length - decide} approve`,
              tone: warn(state.waiting.length, 'warning'),
            },
            { key: 'blockers', label: 'blockers', value: String(state.blockers.length), sub: 'to clear', tone: warn(state.blockers.length, 'error') },
            { key: 'flags', label: 'flags', value: String(state.flags.length), sub: 'open', tone: warn(state.flags.length, 'warning') },
            { key: 'tools', label: 'tools', value: String(state.tools.length), sub: 'not ready', tone: warn(state.tools.length, 'warning') },
          ]
        : []),
      {
        key: 'lead',
        label: 'lead',
        value: money(self.usd),
        sub: [self.model, self.context ? `${Math.round(self.context)}% context` : ''].filter(Boolean).join(SEP),
      },
      {
        key: 'agents',
        label: 'agents',
        value: `${running.length} working`,
        sub: `${list.length - running.length} done${SEP}${money(usd)}`,
        tone: warn(running.length, 'suggestion'),
      },
    ]

    // The band has a fixed height. A table shows one page of rows that fits it; Prev and Next turn the page.
    // The feedback tab also holds the warning, so its page is shorter.
    const fits = look.tab === 'feedback' ? 3 : 5
    const size = e.surface === 'terminal' ? Math.max(1, Math.min(fits, e.props.maxRows - (look.tab === 'feedback' ? 8 : 5))) : fits
    const pageOf = <T,>(all: T[]) => {
      const last = Math.max(0, Math.ceil(all.length / size) - 1)
      const page = Math.min(Math.max(0, look.page || 0), last)

      return { rows: all.slice(page * size, page * size + size), first: page * size, page, last, total: all.length }
    }
    const numbers = (first: number, n: number) => Array.from({ length: n }, (_, i) => String(first + i + 1))

    const agentPage = pageOf([...running, ...list.filter(a => a.endedAt).reverse()])
    const shown = agentPage.rows
    const agentTable: Column[] = [
      {
        key: 'state',
        label: 'State',
        cells: shown.map(a => (a.endedAt ? (a.status === 'completed' ? 'done' : a.status) : 'works')),
        tones: shown.map(a => (a.endedAt ? undefined : 'suggestion')),
      },
      { key: 'role', label: 'Role', cells: shown.map(a => a.role) },
      { key: 'model', label: 'Model', cells: shown.map(a => a.model || '-') },
      { key: 'task', label: 'Task', cells: shown.map(a => a.task || '-'), isWide: true },
      { key: 'tokens', label: 'Tokens', cells: shown.map(a => count(a.tokens)) },
      { key: 'cost', label: 'Cost', cells: shown.map(a => money(a.usd)) },
      { key: 'time', label: 'Time', cells: shown.map(a => span((a.endedAt || now) - a.startedAt)) },
    ]
    const featurePage = pageOf(features)
    const featureTable: Column[] = [
      { key: 'n', label: '#', cells: numbers(featurePage.first, featurePage.rows.length) },
      { key: 'feature', label: 'Feature', cells: featurePage.rows.map(f => f.name.slice(0, 40)), isWide: true },
      { key: 'status', label: 'Status', cells: featurePage.rows.map(f => f.status) },
      { key: 'size', label: 'Size', cells: featurePage.rows.map(f => f.size) },
    ]
    // The list behind one figure of the board: the documents it counts, and why each one is there.
    const listed: BandItem[] = look.list && state ? state[look.list] : []
    const listPage = pageOf(listed)
    const listTable: Column[] = [
      { key: 'n', label: '#', cells: numbers(listPage.first, listPage.rows.length) },
      { key: 'document', label: look.list ? LIST_LABELS[look.list] : '', cells: listPage.rows.map(x => x.title.slice(0, 44)) },
      { key: 'what', label: 'What', cells: listPage.rows.map(x => x.what), isWide: true },
    ]
    const entryPage = pageOf(state?.entries ?? [])
    const feedbackTable: Column[] = [
      { key: 'n', label: '#', cells: numbers(entryPage.first, entryPage.rows.length) },
      { key: 'entry', label: 'Entry', cells: entryPage.rows.map(x => x.title.slice(0, 70)), isWide: true },
      { key: 'kind', label: 'Kind', cells: entryPage.rows.map(x => x.kind) },
      { key: 'severity', label: 'Severity', cells: entryPage.rows.map(x => x.severity || '-') },
      { key: 'created', label: 'Created', cells: entryPage.rows.map(x => x.created) },
    ]

    // A graphical surface has a proportional font: text columns do not line up there, so the tiles and tables are drawings.
    const { Svg } = e.surface === 'desktop' ? $.ui.resolve(e) : { Svg: undefined }
    const rule = !Svg && (
      <Text dimColor wrap="truncate-end">
        {'─'.repeat(e.props.bodyColumns)}
      </Text>
    )
    const table = (columns: Column[]) =>
      Svg ? (
        <Svg
          source={tableSvg(columns)}
          alt={Array.from({ length: columns[0]?.cells.length ?? 0 }, (_, row) => columns.map(c => c.cells[row]).join(' ')).join('; ')}
        />
      ) : (
        <Box flexDirection="row" gap={3}>
          {columns.map(c => (
            <Box key={c.key} flexDirection="column">
              <Text dimColor>{c.label}</Text>
              {c.cells.map((cell, i) => (
                <Text color={c.tones?.[i]} wrap="truncate-end">
                  {cell}
                </Text>
              ))}
            </Box>
          ))}
        </Box>
      )

    // A document of the project, shown in a pane beside the conversation.
    const open = async (title: string, path: string) => {
      const root = (await $.session.repo().catch(() => null))?.root ?? (await $.session.cwd())
      await update($, doc, () => ({ title, file: `${root}/docs/${path}` }))
      const opened = await $.ui.open({ id: PANE, title }).catch(() => ({ isPlaced: false }))

      if (!opened.isPlaced) {
        $.ui.toast(`wolfpack: this surface shows no pane. The document is docs/${path}`)
      }
    }
    const show = (list: BandView['list']) => update($, view, old => ({ ...old, list, page: 0 }))
    const turn = (by: number) => update($, view, old => ({ ...old, page: Math.max(0, (old.page || 0) + by) }))
    // The row under a table. A drawing takes no press, so a row's document opens from the button with the row's number.
    // Then come the tab's own actions, and at the right where the page is in the list and the two buttons that turn it.
    const foot = (
      at: { rows: unknown[]; first: number; page: number; last: number; total: number },
      docs: { title: string; path: string }[],
      actions: ReturnType<typeof table>[] = [],
    ) => (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {docs.length > 0 && <Text dimColor>Open</Text>}
        {docs.map((d, i) => (
          <Button key={`open-${at.first + i + 1}`} label={String(at.first + i + 1)} onPress={() => open(d.title, d.path)} />
        ))}
        {actions}
        <Box flexGrow={1} />
        <Text dimColor>{`${at.first + 1}–${at.first + at.rows.length} of ${at.total}`}</Text>
        {at.last > 0 && <Button key="prev" plain dimColor={at.page === 0} label="‹ Prev" onPress={() => turn(-1)} />}
        {at.last > 0 && <Button key="next" plain dimColor={at.page === at.last} label="Next ›" onPress={() => (at.page < at.last ? turn(1) : undefined)} />}
      </Box>
    )
    // The report is the text of every open entry. The Brain reads it in the issue form before it is sent: nothing is posted from here.
    const copyReport = async () => {
      const root = (await $.session.repo().catch(() => null))?.root ?? (await $.session.cwd())
      const report = await $.process
        .run(['python3', `${$.plugin.root}/skills/docs-system/scripts/check_docs.py`, '--feedback', root], { cwd: root, timeoutMs: 20000 })
        .catch(() => undefined)

      if (!report || report.exitCode !== 0 || !report.stdout.trim()) {
        $.ui.toast('wolfpack: could not build the feedback report')

        return
      }
      const done = await $.ui.copy({ text: report.stdout, surface: e.surface })
      $.ui.toast(done.isCopied ? 'Feedback report copied. Read it, then paste it into the issue.' : `Copy failed: ${done.reason}`)
    }
    const issue = <Link href={`${ISSUES}?title=${encodeURIComponent(`wolfpack ${release} feedback`)}`} label="Open a GitHub issue" />

    const tilesBox = Svg ? (
      <Svg source={tilesSvg(tiles)} alt={tiles.map(t => `${t.label} ${t.value}`).join(', ')} />
    ) : (
      <Box flexDirection="row" gap={2}>
        {tiles.map(t => (
          <Box key={t.key} flexDirection="column" width={Math.max(10, Math.floor(e.props.bodyColumns / tiles.length) - 2)}>
            <Text dimColor>{t.label}</Text>
            <Text bold color={t.tone}>
              {t.value}
            </Text>
            <Text dimColor wrap="truncate-end">
              {t.sub}
            </Text>
          </Box>
        ))}
      </Box>
    )

    const body =
      look.tab === 'agents' ? (
        agentPage.total === 0 ? (
          <Text dimColor>No agent has run in this session.</Text>
        ) : (
          <Box flexDirection="column" gap={Svg ? 1 : 0}>
            {table(agentTable)}
            {foot(agentPage, [])}
          </Box>
        )
      ) : look.tab === 'features' ? (
        featurePage.total === 0 ? (
          <Text dimColor>No feature is in work.</Text>
        ) : (
          <Box flexDirection="column" gap={Svg ? 1 : 0}>
            {table(featureTable)}
            {foot(featurePage, featurePage.rows.map(f => ({ title: f.name, path: f.path })))}
          </Box>
        )
      ) : look.tab === 'feedback' ? (
        entryPage.total === 0 ? (
          <Box flexDirection="row" gap={2}>
            <Text dimColor>No open feedback about wolfpack itself.</Text>
            {issue}
          </Box>
        ) : (
          <Box flexDirection="column" gap={Svg ? 1 : 0}>
            {table(feedbackTable)}
            <Text bold color="warning">
              ⚠ An AI wrote these. Before you send, open each entry: no code, file names, data or secrets of your project.
            </Text>
            {foot(
              entryPage,
              entryPage.rows.map(x => ({ title: x.title, path: x.path })),
              [<Button key="copy-report" label="Copy report" onPress={copyReport} />, issue],
            )}
          </Box>
        )
      ) : look.list && state ? (
        <Box flexDirection="column" gap={Svg ? 1 : 0}>
          {listPage.total === 0 ? <Text dimColor>{`${LIST_LABELS[look.list]}: nothing now.`}</Text> : table(listTable)}
          {foot(
            listPage,
            listPage.rows.map(x => ({ title: x.title, path: x.path })),
            [<Button key="back" plain label="‹ Board" onPress={() => show('')} />],
          )}
        </Box>
      ) : (
        <Box flexDirection="column" gap={Svg ? 1 : 0}>
          {tilesBox}
          {state && (
            <Box flexDirection="row" alignItems="center" gap={1}>
              <Text dimColor>Show</Text>
              {LISTS.map(list => (
                // A list with nothing in it stays quiet.
                <Button
                  key={`list-${list}`}
                  label={`${LIST_LABELS[list]} ${state[list].length}`}
                  {...(state[list].length === 0 ? { plain: true as const, dimColor: true } : {})}
                  onPress={() => show(list)}
                />
              ))}
              <Box flexGrow={1} />
              <Text dimColor>{`as of ${new Date(state.at).toTimeString().slice(0, 5)}`}</Text>
              <Button key="refresh" plain label="Refresh" onPress={() => refresh($, true)} />
            </Box>
          )}
          {/* The warnings get a line of their own: next to the buttons they had no room and broke into columns. */}
          {state && (state.adapt || state.errors > 0) && (
            <Box flexDirection="row" gap={2}>
              {state.errors > 0 && <Text color="error" wrap="truncate-end">{`docs check: ${state.errors} error${state.errors > 1 ? 's' : ''}`}</Text>}
              {state.adapt && <Text color="warning" wrap="truncate-end">{`adapt: ${state.adapt}`}</Text>}
            </Box>
          )}
        </Box>
      )

    return (
      <Box flexDirection="column" width={width} gap={Svg ? 1 : 0}>
        <Box flexDirection="row" alignItems="center" gap={2}>
          {name}
          {TABS.map(tab => (
            // The open tab takes the surface's main-action look; the others stay quiet.
            <Button
              key={tab}
              label={LABELS[tab] + (tab === 'feedback' && state?.entries.length ? ` ${state.entries.length}` : '')}
              {...(look.tab === tab ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })}
              onPress={() => update($, view, old => ({ ...old, tab, page: 0, list: '' as const }))}
            />
          ))}
          {state === null && <Text dimColor>no docs system in this folder</Text>}
          <Box flexGrow={1} />
          <Button key="compact" plain label="Compact" onPress={flip} />
        </Box>
        {rule}
        {body}
      </Box>
    )
  })

  // The document a press on a list opened: its text without the frontmatter.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Markdown, Text } = $.ui.resolve(e)
    const shown = await read($, doc)
    const text = shown ? await $.fs.read(shown.file).catch(() => '') : ''

    return (
      <Box flexDirection="column">
        {text ? <Markdown text={text.replace(/^---\n[\s\S]*?\n---\n/, '')} /> : <Text dimColor>The document could not be read.</Text>}
      </Box>
    )
  })
}
