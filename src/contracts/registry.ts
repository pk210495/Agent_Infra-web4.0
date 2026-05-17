import type { AgentProfile } from '../domain/agent.js';

export interface AgentRegistry {
  register(agent: AgentProfile): Promise<AgentProfile>;
  upsert(agent: AgentProfile): Promise<AgentProfile>;
  get(agentId: string): Promise<AgentProfile | undefined>;
  list(): Promise<AgentProfile[]>;
  recordHeartbeat(agentId: string, heartbeatAt: string): Promise<AgentProfile>;
  setStatus(agentId: string, status: AgentProfile['status']): Promise<AgentProfile>;
  findByKind(kind: AgentProfile['kind']): Promise<AgentProfile[]>;
}
