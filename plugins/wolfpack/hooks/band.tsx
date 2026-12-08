// The wolfpack band: a row above the prompt that says which role works on what,
// and what each agent of this session has used. It reads the engine's own agent
// list and cost ledger, so it sends nothing to a model and costs no tokens.
import { atom, read, update } from 'claude-code'
import type { AgentInfo, Register } from 'claude-code'

import type { BandAgent } from '../types'

const agents = atom({ plugin: 'wolfpack', key: 'agents' } as const, [])
const isHidden = atom({ plugin: 'wolfpack', key: 'isHidden' } as const, false)
const sessionUsd = atom({ plugin: 'wolfpack', key: 'sessionUsd' } as const, 0)

const COMMAND = 'wolfpack-band'
const RUNNING = ['pending', 'running', 'waiting']

const count = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n)
const money = (usd: number) => `$${usd.toFixed(2)}`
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
export const merge = (old: BandAgent[], live: AgentInfo[], now: number): BandAgent[] => {
  const seen = new Map(old.map(a => [a.id, a]))

  for (const a of live) {
    const before = seen.get(a.id)
    const isRunning = RUNNING.includes(a.status)
    seen.set(a.id, {
      id: a.id,
      role: a.type.replace(/^wolfpack:/, ''),
      task: ((a.description || a.label).split('\n')[0] ?? '').slice(0, 60),
      status: a.status,
      model: (a.model ?? before?.model ?? '').replace(/^claude-/, ''),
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

export const register: Register = on => {
  let timer: { cancel: () => void } | undefined

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'Show or hide the wolfpack band above the prompt',
    })

    return next(e)
  })

  on('command.run', { command: COMMAND }, async $ => {
    const hidden = !(await read($, isHidden))
    await update($, isHidden, () => hidden)

    return { text: hidden ? 'wolfpack band hidden.' : 'wolfpack band shown.' }
  })

  on('agent.spawn', async ($, e, next) => {
    const started = await next(e)
    const refresh = async () => {
      const now = await $.clock.now()
      const live = await $.agent.list()
      const usage = await $.session.usage().catch(() => undefined)
      await update($, sessionUsd, old => usage?.cost?.usd ?? old)
      await update($, agents, old => merge(old, live, now))

      if (timer && !live.some(a => RUNNING.includes(a.status))) {
        timer.cancel()
        timer = undefined
      }
    }

    void refresh().catch(() => undefined)
    // While an agent works, read the figures again every five seconds.
    try {
      timer ??= $.clock.every(5000, () => void refresh().catch(() => undefined))
    } catch {
      // No timer: the band is read again when the agent reports.
    }

    return started
  })

  on('agent.report', async ($, e, next) => {
    const report = await next(e)

    try {
      const now = await $.clock.now()
      const live = await $.agent.list()
      await update($, agents, old => merge(old, live, now))
    } catch {
      // The band never stops a report.
    }

    return report
  })

  on('turn.complete', async ($, e, next) => {
    try {
      const now = await $.clock.now()
      const live = await $.agent.list()
      const usage = await $.session.usage().catch(() => undefined)
      await update($, sessionUsd, old => usage?.cost?.usd ?? old)
      await update($, agents, old => merge(old, live, now))
    } catch {
      // The band never stops a turn.
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, agents)

    if (e.props.hasSurvey || list.length === 0 || (await read($, isHidden))) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const now = await $.clock.now()
    const running = list.filter(a => !a.endedAt)
    const tokens = list.reduce((n, a) => n + a.tokens, 0)
    const usd = list.reduce((n, a) => n + a.usd, 0)
    const session = await read($, sessionUsd)
    const head =
      `wolfpack  ${running.length} working, ${list.length - running.length} done  ·  ` +
      `agents ${count(tokens)} tokens ${money(usd)}` +
      (session ? `  ·  session ${money(session)}` : '')

    if (e.props.isCollapsed) {
      return <Text dimColor>{head}</Text>
    }

    // Working agents first, then the latest that ended.
    const room = Math.max(0, Math.min(5, e.props.maxRows - 1))
    const rows = [...running, ...list.filter(a => a.endedAt).reverse()].slice(0, room)

    return (
      <Box flexDirection="column">
        <Text dimColor>{head}</Text>
        {rows.map(a => (
          <Text dimColor={Boolean(a.endedAt)}>
            {a.endedAt ? (a.status === 'completed' ? 'done' : a.status) : 'works'} {a.role}
            {a.model ? ` (${a.model})` : ''}: {a.task}
            {'  ·  '}
            {count(a.tokens)} tokens{'  ·  '}
            {money(a.usd)}
            {'  ·  '}
            {span((a.endedAt || now) - a.startedAt)}
          </Text>
        ))}
      </Box>
    )
  })
}
