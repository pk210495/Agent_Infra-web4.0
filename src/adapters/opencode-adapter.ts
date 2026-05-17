import { BaseLiveCommandAgentAdapter, type LiveCommandAdapterConfig } from './base-agent-adapter.js';

export class OpenCodeAdapter extends BaseLiveCommandAgentAdapter {
  constructor(config?: LiveCommandAdapterConfig) {
    super({
      agentKind: 'OpenCode',
      adapterId: 'opencode-adapter',
      runtimeName: 'OPENCODE'
    }, config);
  }
}
