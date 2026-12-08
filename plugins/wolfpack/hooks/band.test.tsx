import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'wolfpack',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 8,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 8 },
    view: {},
  },
} as const

const AGENTS = [
  { id: 'a1', role: 'developer', task: 'add the slug command', status: 'completed', model: 'sonnet-5-5', tokens: 41000, usd: 0.12, startedAt: 0, endedAt: 65000 },
  { id: 'a2', role: 'code-reviewer', task: 'review the branch', status: 'running', model: 'opus-5-5', tokens: 1250000, usd: 0.4, startedAt: 0, endedAt: 0 },
]
const LEAD = { model: 'fable-5-2', usd: 2.58, context: 41.2 }
const VERSION = '0.20.0'
const BOARD = {
  version: '0.20.0',
  waiting: 2,
  blockers: 1,
  tools: 0,
  feedback: 1,
  features: [{ name: 'export-csv', status: 'building', size: 'M' }],
}

const STATUS = `---
type: status
---
# Status

## Waiting for the Brain
| Document | Type | Status | Created |
|---|---|---|---|
| ["Search without a server"](decisions/20261205/search-without-a-server.md) | decision | proposed | 2026-12-05 |

## Features
| Feature | Status | Size | Security | Privacy | Performance | Merge | Still missing for the next stage |
|---|---|---|---|---|---|---|---|
| ["Note search"](backlog/features/20261205/note-search.md) | evaluating | S | none | none | none | brain | - |

## Blockers and flags
None.

## Debt
- tooling, gap: Accessibility check on web ([Tooling](tooling.md))
- [An issue](backlog/issues/20261205/an-issue.md)

## wolfpack feedback
None.

## Health
- Open issues: 1
`

test('the band shows the board, the lead and each agent with its model', async ($, on) => {
  on('state.get', (_, e) => ({
    value: {
      value: e.key === 'agents' ? AGENTS : e.key === 'lead' ? LEAD : e.key === 'board' ? BOARD : e.key === 'version' ? VERSION : false,
      version: 1,
    },
  }))
  on('clock.now', () => ({ value: 70000 }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const line = async (text: RegExp) => (await ui.find({ type: 'Text', text }))?.text

    expect(await line(/^wolfpack/)).toBe(
      'wolfpack 0.20.0  ·  waits for you: 2  ·  blockers: 1  ·  tools not ready: 0  ·  feedback: 1',
    )
    expect(await line(/^features/)).toBe('features  ·  export-csv: building (M)')
    expect(await line(/^lead/)).toBe('lead (fable-5-2)  ·  $2.58  ·  context 41%')
    expect(await line(/^agents/)).toBe('agents  ·  1 working, 1 done  ·  1.29M tokens  ·  $0.52')
    expect(await line(/^works/)).toBe(
      'works code-reviewer (opus-5-5): review the branch  ·  1.25M tokens  ·  $0.40  ·  1m 10s',
    )
    expect(await line(/^done/)).toBe(
      'done developer (sonnet-5-5): add the slug command  ·  41k tokens  ·  $0.12  ·  1m 5s',
    )
    await ui.unmount()
  }
})

test('a session start reads the board, the lead model and the cost', async ($, on) => {
  on('command.register', () => ({ value: { command: 'wolfpack-band' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: 1000 }))
  on('agent.list', () => ({ value: [] }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000, percent: 12 }, rateLimits: [], cost: { usd: 1.5 } },
  }))
  on('session.model', () => ({ value: 'claude-fable-5-2' }))
  on('session.repo', () => ({ value: { root: '/repo', remote: null, internal: false, name: null } }))
  on('fs.exists', (_, e) => ({ value: e.path === '/repo/docs/status.md' }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('plugin.json') ? '{"version":"9.9.9"}' : STATUS }))

  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const line = async (text: RegExp) => (await ui.find({ type: 'Text', text }))?.text

  expect(await line(/^wolfpack/)).toBe(
    'wolfpack 9.9.9  ·  waits for you: 1  ·  blockers: 0  ·  tools not ready: 1  ·  feedback: 0',
  )
  expect(await line(/^features/)).toBe('features  ·  note-search: evaluating (S)')
  expect(await line(/^lead/)).toBe('lead (fable-5-2)  ·  $1.50  ·  context 12%')
  await ui.unmount()
})

test('with no docs system and no agent the band is one line', async ($, on) => {
  on('clock.now', () => ({ value: 1000 }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })

    expect((await ui.find({ type: 'Text', text: /^wolfpack/ }))?.text).toBe(
      'wolfpack  ·  no docs system in this folder  ·  lead  ·  $0.00',
    )
    await ui.unmount()
  }
})
