import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'wolfpack',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 6,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 6 },
    view: {},
  },
} as const

const AGENTS = [
  { id: 'a1', role: 'developer', task: 'add the slug command', status: 'completed', model: 'sonnet-5-5', tokens: 41000, usd: 0.12, startedAt: 0, endedAt: 65000 },
  { id: 'a2', role: 'code-reviewer', task: 'review the branch', status: 'running', model: 'opus-5-5', tokens: 1250000, usd: 0.4, startedAt: 0, endedAt: 0 },
]

test('the band names each role, its task and what it used', async ($, on) => {
  on('state.get', (_, e) => ({
    value: { value: e.key === 'agents' ? AGENTS : e.key === 'sessionUsd' ? 3.1 : false, version: 1 },
  }))

  on('clock.now', () => ({ value: 70000 }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })

    expect((await ui.find({ type: 'Text', text: /^wolfpack/ }))?.text).toBe(
      'wolfpack  1 working, 1 done  ·  agents 1.29M tokens $0.52  ·  session $3.10',
    )
    expect((await ui.find({ type: 'Text', text: /code-reviewer/ }))?.text).toMatch(
      /^works code-reviewer \(opus-5-5\): review the branch {2}· {2}1\.25M tokens {2}· {2}\$0\.40 {2}· {2}1m 10s$/,
    )
    expect((await ui.find({ type: 'Text', text: /developer/ }))?.text).toBe(
      'done developer (sonnet-5-5): add the slug command  ·  41k tokens  ·  $0.12  ·  1m 5s',
    )
    await ui.unmount()
  }
})

test('with no agent in the session the band draws nothing of its own', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})
