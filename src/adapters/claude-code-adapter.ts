import { BaseLiveCommandAgentAdapter, type LiveCommandAdapterConfig } from './base-agent-adapter.js';

export class ClaudeCodeAdapter extends BaseLiveCommandAgentAdapter {
  constructor(config?: LiveCommandAdapterConfig) {
    super({
      agentKind: 'ClaudeCode',
      adapterId: 'claude-code-adapter',
      runtimeName: 'CLAUDE_CODE'
    }, config);
  }
}
