import { BaseLiveCommandAgentAdapter, type LiveCommandAdapterConfig } from './base-agent-adapter.js';

export class OpenClawAdapter extends BaseLiveCommandAgentAdapter {
  constructor(config?: LiveCommandAdapterConfig) {
    super({
      agentKind: 'OpenClaw',
      adapterId: 'openclaw-adapter',
      runtimeName: 'OPENCLAW'
    }, config);
  }
}
