import { BaseLiveCommandAgentAdapter, type LiveCommandAdapterConfig } from './base-agent-adapter.js';

export class CodexAdapter extends BaseLiveCommandAgentAdapter {
  constructor(config?: LiveCommandAdapterConfig) {
    super({
      agentKind: 'Codex',
      adapterId: 'codex-adapter',
      runtimeName: 'CODEX'
    }, config);
  }
}
