// The wolfpack band: rows above the prompt with everything wolfpack knows about
// this session. The board (what waits for the Brain, blockers, tools, feedback,
// the features in work), the lead thread (model, cost, context) and each agent
// (role, model, task, tokens, cost, time). It reads the engine's own figures and
// docs/status.md, so it sends nothing to a model and costs no tokens.
import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register } from 'claude-code'

import type { BandAgent, BandBoard } from '../types'

const agents = atom({ plugin: 'wolfpack', key: 'agents' } as const, [])
const isHidden = atom({ plugin: 'wolfpack', key: 'isHidden' } as const, false)
const lead = atom({ plugin: 'wolfpack', key: 'lead' } as const, { model: '', usd: 0, context: 0 })
const board = atom({ plugin: 'wolfpack', key: 'board' } as const, null)
const version = atom({ plugin: 'wolfpack', key: 'version' } as const, '')

const COMMAND = 'wolfpack-band'
const RUNNING = ['pending', 'running', 'waiting']
const SEP = '  ·  '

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
  features: rows(section(text, 'Features')).map(cells => ({
    // The cell is a link: ["Title"](path/name.md). The file name is the feature's name.
    name: (/\/([^/]+)\.md\)$/.exec(cells[0] ?? '')?.[1] ?? cells[0] ?? '').slice(0, 30),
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

    const { Box, Text } = $.ui.resolve(e)
    const now = await $.clock.now()
    const self = await read($, lead)
    const release = await read($, version)
    const running = list.filter(a => !a.endedAt)
    const usd = list.reduce((n, a) => n + a.usd, 0)

    const head = [
      `wolfpack${release ? ` ${release}` : ''}`,
      ...(state
        ? [
            `waits for you: ${state.waiting}`,
            `blockers: ${state.blockers}`,
            `tools not ready: ${state.tools}`,
            `feedback: ${state.feedback}`,
          ]
        : ['no docs system in this folder']),
    ].join(SEP)
    const leadRow =
      `lead${self.model ? ` (${self.model})` : ''}` +
      SEP +
      money(self.usd) +
      (self.context ? `${SEP}context ${Math.round(self.context)}%` : '')
    const agentRow =
      `agents${SEP}${running.length} working, ${list.length - running.length} done` +
      SEP +
      `${count(list.reduce((n, a) => n + a.tokens, 0))} tokens${SEP}${money(usd)}`

    // No docs system and no agent: one line, so the Brain sees that wolfpack is loaded and what the session costs.
    if (state === null && list.length === 0) {
      return (
        <Text dimColor>
          {head}
          {SEP}
          {leadRow}
        </Text>
      )
    }

    if (e.props.isCollapsed) {
      return (
        <Text dimColor>
          {`wolfpack${SEP}`}
          {state ? `waits for you: ${state.waiting}${SEP}` : ''}
          {leadRow}
          {SEP}
          {`agents ${running.length} working ${money(usd)}`}
        </Text>
      )
    }

    const features = state?.features ?? []
    const featureRow =
      'features' +
      SEP +
      features
        .slice(0, 3)
        .map(f => `${f.name}: ${f.status} (${f.size})`)
        .join(SEP) +
      (features.length > 3 ? `${SEP}+${features.length - 3} more` : '')

    // The fixed rows first; the agents take what room is left: working ones, then the latest that ended.
    const fixed = [head, ...(features.length ? [featureRow] : []), leadRow, ...(list.length ? [agentRow] : [])]
    const room = Math.max(0, Math.min(5, e.props.maxRows - fixed.length))
    const shown = [...running, ...list.filter(a => a.endedAt).reverse()].slice(0, room)

    return (
      <Box flexDirection="column">
        {fixed.slice(0, Math.max(1, e.props.maxRows)).map(line => (
          <Text dimColor>{line}</Text>
        ))}
        {shown.map(a => (
          <Text dimColor={Boolean(a.endedAt)}>
            {a.endedAt ? (a.status === 'completed' ? 'done' : a.status) : 'works'} {a.role}
            {a.model ? ` (${a.model})` : ''}: {a.task}
            {SEP}
            {count(a.tokens)} tokens{SEP}
            {money(a.usd)}
            {SEP}
            {span((a.endedAt || now) - a.startedAt)}
          </Text>
        ))}
      </Box>
    )
  })
}
