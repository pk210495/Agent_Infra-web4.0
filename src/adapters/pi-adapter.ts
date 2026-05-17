import { BaseLiveCommandAgentAdapter, type LiveCommandAdapterConfig } from './base-agent-adapter.js';

export class PiAdapter extends BaseLiveCommandAgentAdapter {
  constructor(config?: LiveCommandAdapterConfig) {
    super({
      agentKind: 'Pi',
      adapterId: 'pi-adapter',
      runtimeName: 'PI'
    }, config);
  }
}
