// The wolfpack band: rows above the prompt with everything wolfpack knows about
// this session. The board (what waits for the Brain, blockers, tools, feedback,
// the features in work), the lead thread (model, cost, context) and each agent
// (role, model, task, tokens, cost, time). It reads the engine's own figures and
// docs/status.md, so it sends nothing to a model and costs no tokens.
import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { BandAgent, BandBoard, BandView } from '../types'
import { stripSvg, stripWidths, tableSvg, tilesSvg } from './band-svg'
import type { Column, Tile, Tone } from './band-svg'

const agents = atom({ plugin: 'wolfpack', key: 'agents' } as const, [])
const isHidden = atom({ plugin: 'wolfpack', key: 'isHidden' } as const, false)
const lead = atom({ plugin: 'wolfpack', key: 'lead' } as const, { model: '', usd: 0, context: 0 })
const board = atom({ plugin: 'wolfpack', key: 'board' } as const, null)
const version = atom({ plugin: 'wolfpack', key: 'version' } as const, '')
const view = atom({ plugin: 'wolfpack', key: 'view' } as const, { tab: 'board', isCompact: false, isAll: false })
// The document the Brain opened from a list, shown in a pane.
const doc = atom({ plugin: 'wolfpack', key: 'doc' } as const, null)

const COMMAND = 'wolfpack-band'
const PANE = 'wolfpack-document'
const RUNNING = ['pending', 'running', 'waiting']
const SEP = '  ·  '
const TABS = ['board', 'agents', 'features', 'feedback'] as const
const LABELS = { board: 'Board', agents: 'Agents', features: 'Features', feedback: 'Feedback' } as const
// The plugin's own repository. Feedback about wolfpack itself goes to its issues.
const REPO = 'https://github.com/mstfcck/mstfcck-plugins'
const ISSUES = `${REPO}/issues/new`
// A feature that is further in the workflow comes first; an idea nobody works on comes last.
const STAGES = ['verifying', 'building', 'designing', 'approved', 'evaluating', 'idea']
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

// The text under one "## " heading of the generated board.
const section = (text: string, heading: string) =>
  (text.split(`\n## ${heading}\n`)[1] ?? '').split('\n## ')[0] ?? ''
// The rows of a Markdown table, without its two heading lines.
const rows = (part: string) =>
  part
    .split('\n')
    .filter(line => line.startsWith('|'))
    .slice(2)
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))

const parseBoard = (text: string, version: string): BandBoard => ({
  version,
  waiting: rows(section(text, 'Waiting for the Brain')).length,
  blockers: rows(section(text, 'Blockers and flags')).length,
  tools: section(text, 'Debt').split('\n').filter(line => line.startsWith('- tooling,')).length,
  feedback: rows(section(text, 'wolfpack feedback')).length,
  entries: rows(section(text, 'wolfpack feedback')).map(cells => ({
    // The cell is a link: ["Title"](path). The title is what went wrong, in one line.
    title: (/^\["?(.*?)"?\]\(/.exec(cells[0] ?? '')?.[1] ?? cells[0] ?? '').slice(0, 70),
    path: /\]\(([^)]+)\)$/.exec(cells[0] ?? '')?.[1] ?? '',
    kind: cells[1] ?? '',
    severity: cells[2] ?? '',
    created: cells[3] ?? '',
  })),
  features: rows(section(text, 'Features')).map(cells => ({
    // The cell is a link: ["Title"](path/name.md). The file name is the feature's name.
    name: (/\/([^/]+)\.md\)$/.exec(cells[0] ?? '')?.[1] ?? cells[0] ?? '').slice(0, 40),
    path: /\]\(([^)]+)\)$/.exec(cells[0] ?? '')?.[1] ?? '',
    status: cells[1] ?? '',
    size: cells[2] ?? '-',
  })),
})

let timer: { cancel: () => void } | undefined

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
      const file = `${root}/docs/status.md`
      let found: BandBoard = null

      const manifest = await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).catch(() => '{}')
      const release = String(JSON.parse(manifest).version ?? '')
      await update($, version, () => release)

      if (await $.fs.exists(file)) {
        found = parseBoard(await $.fs.read(file), release)
      }

      await update($, board, () => found)
    }

    const isBusy = live.some(a => RUNNING.includes(a.status))

    if (isBusy && !timer) {
      // While an agent works, read the figures again every five seconds.
      timer = $.clock.every(5000, () => void refresh($, false))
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
    const look: BandView = (await read($, view)) || { tab: 'board', isCompact: false, isAll: false }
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
              { key: 'waits', text: `waits for you ${state.waiting}`, tone: warn(state.waiting, 'warning') },
              { key: 'blockers', text: `blockers ${state.blockers}`, tone: warn(state.blockers, 'error') },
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

    const tiles: Tile[] = [
      ...(state
        ? [
            { key: 'waits', label: 'waits for you', value: String(state.waiting), sub: 'to decide', tone: warn(state.waiting, 'warning') },
            { key: 'blockers', label: 'blockers', value: String(state.blockers), sub: 'open flags', tone: warn(state.blockers, 'error') },
            { key: 'tools', label: 'tools not ready', value: String(state.tools), sub: 'to set up', tone: warn(state.tools, 'warning') },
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

    // The header, the line and the table's heading take rows; the table's rows take what is left, six at most.
    // "Show all" lifts the limit: a band taller than its room scrolls.
    const room = look.isAll ? 200 : Math.max(1, Math.min(6, e.props.maxRows - 4))
    const shown = [...running, ...list.filter(a => a.endedAt).reverse()].slice(0, room)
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
    const featureRows = features.slice(0, room)
    const entries = state?.entries ?? []
    const entryRows = entries.slice(0, room)

    // A graphical surface has a proportional font: text columns do not line up there, so the tiles and tables are drawings.
    const { Svg } = e.surface === 'desktop' ? $.ui.resolve(e) : { Svg: undefined }
    const rule = !Svg && (
      <Text dimColor wrap="truncate-end">
        {'─'.repeat(e.props.bodyColumns)}
      </Text>
    )
    // Under a table that leaves rows out: one press shows them all, the next goes back.
    const more = (rows: number, total: number) =>
      (total > rows || (look.isAll && total > 6)) && (
        <Box flexDirection="row">
          <Button
            key="all"
            plain
            dimColor
            label={look.isAll ? 'Show fewer' : `+${total - rows} more  ·  Show all ${total}`}
            onPress={() => update($, view, old => ({ ...old, isAll: !old.isAll }))}
          />
        </Box>
      )
    const table = (columns: Column[], rows: number, total: number, empty: string) =>
      rows === 0 ? (
        <Text dimColor>{empty}</Text>
      ) : (
        <Box flexDirection="column">
          {Svg ? (
            <Svg source={tableSvg(columns)} alt={Array.from({ length: rows }, (_, row) => columns.map(c => c.cells[row]).join(' ')).join('; ')} />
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
          )}
          {more(rows, total)}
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
    // A list: each row is a button that opens its document, then the other columns at the right, each ending at the same edge.
    const listOf = (first: string, items: { key: string; title: string; path: string }[], right: Column[], total: number, empty: string) => {
      const widths = stripWidths(right)
      const strip = (texts: string[], isHeading: boolean) =>
        Svg ? (
          <Svg source={stripSvg(texts, widths, isHeading)} alt={texts.join(' ')} />
        ) : (
          <Box flexDirection="row" gap={2}>
            {texts.map((text, i) => (
              <Box width={Math.max(...[right[i]?.label ?? '', ...(right[i]?.cells ?? [])].map(x => x.length))} justifyContent="flex-end">
                <Text dimColor={isHeading}>{text}</Text>
              </Box>
            ))}
          </Box>
        )

      return items.length === 0 ? (
        <Text dimColor>{empty}</Text>
      ) : (
        <Box flexDirection="column">
          <Box flexDirection="row" alignItems="center">
            <Text dimColor>{first}</Text>
            <Box flexGrow={1} />
            {strip(right.map(c => c.label), true)}
          </Box>
          {items.map((item, row) => (
            <Box key={`row-${item.key}`} flexDirection="row" alignItems="center">
              <Button key={`open-${item.key}`} plain label={item.title} onPress={() => open(item.title, item.path)} />
              <Box flexGrow={1} />
              {strip(right.map(c => c.cells[row] ?? ''), false)}
            </Box>
          ))}
          {more(items.length, total)}
        </Box>
      )
    }
    // The report is the text of every open entry. The Brain reads it in the issue form before it is sent: nothing is posted from here.
    const copyReport = async () => {
      const root = (await $.session.repo().catch(() => null))?.root ?? (await $.session.cwd())
      const report = await $.process
        .run(['python3', `${root}/docs/_tools/check_docs.py`, '--feedback', root], { cwd: root, timeoutMs: 20000 })
        .catch(() => undefined)

      if (!report || report.exitCode !== 0 || !report.stdout.trim()) {
        $.ui.toast('wolfpack: could not build the feedback report')

        return
      }
      const done = await $.ui.copy({ text: report.stdout, surface: e.surface })
      $.ui.toast(done.isCopied ? 'Feedback report copied. Read it before you send it.' : `Copy failed: ${done.reason}`)
    }

    const body =
      look.tab === 'agents' ? (
        table(agentTable, shown.length, list.length, 'No agent has run in this session.')
      ) : look.tab === 'features' ? (
        listOf(
          'Feature',
          featureRows.map(f => ({ key: f.name, title: f.name, path: f.path })),
          [
            { key: 'status', label: 'Status', cells: featureRows.map(f => f.status) },
            { key: 'size', label: 'Size', cells: featureRows.map(f => f.size) },
          ],
          features.length,
          'No feature is in work.',
        )
      ) : look.tab === 'feedback' ? (
        <Box flexDirection="column" gap={Svg ? 1 : 0}>
          {listOf(
            'Entry',
            entryRows.map((x, i) => ({ key: String(i), title: x.title, path: x.path })),
            [
              { key: 'kind', label: 'Kind', cells: entryRows.map(x => x.kind) },
              { key: 'severity', label: 'Severity', cells: entryRows.map(x => x.severity || '-') },
              { key: 'created', label: 'Created', cells: entryRows.map(x => x.created) },
            ],
            entries.length,
            'No open feedback about wolfpack itself.',
          )}
          {entries.length > 0 && (
            <Box flexDirection="column" borderStyle="round" borderColor="warning" paddingX={1}>
              <Text bold color="warning">
                ⚠ Read every entry before you send it
              </Text>
              <Text color="warning">
                An AI wrote these entries and can make mistakes. Feedback is about wolfpack only. Make sure that no entry holds code, file
                names, data, names or secrets of your own project. Open an entry to read it, and correct it first.
              </Text>
            </Box>
          )}
          <Box flexDirection="row" alignItems="center" gap={2}>
            {entries.length > 0 && <Button key="copy-report" label="Copy report" onPress={copyReport} />}
            <Link href={`${ISSUES}?title=${encodeURIComponent(`wolfpack ${release} feedback`)}`} label="Open a GitHub issue" />
            <Text dimColor>{entries.length > 0 ? 'Copy the report, then paste it into the issue.' : 'Write what went wrong in the issue.'}</Text>
          </Box>
        </Box>
      ) : Svg ? (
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

    return (
      <Box flexDirection="column" width={width} gap={Svg ? 1 : 0}>
        <Box flexDirection="row" alignItems="center" gap={2}>
          {name}
          {TABS.map(tab => (
            // The open tab takes the surface's main-action look; the others stay quiet.
            <Button
              key={tab}
              label={LABELS[tab] + (tab === 'feedback' && state?.feedback ? ` ${state.feedback}` : '')}
              {...(look.tab === tab ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })}
              onPress={() => update($, view, old => ({ ...old, tab, isAll: false }))}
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
