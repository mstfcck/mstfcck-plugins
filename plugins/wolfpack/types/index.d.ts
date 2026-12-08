export type BandAgent = {
  id: string
  role: string
  task: string
  status: string
  model: string
  tokens: number
  usd: number
  startedAt: number
  endedAt: number
}

declare module 'claude-code' {
  interface PluginState {
    wolfpack: { agents: BandAgent[]; isHidden: boolean; sessionUsd: number }
  }
}
