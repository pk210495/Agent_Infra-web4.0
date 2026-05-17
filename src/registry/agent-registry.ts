import type { AgentProfile } from '../domain/agent.js';
import type { AgentRegistry } from '../contracts/registry.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class InMemoryAgentRegistry implements AgentRegistry {
  private readonly agents = new Map<string, AgentProfile>();

  constructor(seedAgents: AgentProfile[] = []) {
    for (const agent of seedAgents) {
      this.agents.set(agent.agentId, clone(agent));
    }
  }

  async register(agent: AgentProfile): Promise<AgentProfile> {
    if (this.agents.has(agent.agentId)) {
      throw new Error(`Agent already registered: ${agent.agentId}`);
    }
    this.agents.set(agent.agentId, clone(agent));
    return clone(agent);
  }

  async upsert(agent: AgentProfile): Promise<AgentProfile> {
    this.agents.set(agent.agentId, clone(agent));
    return clone(agent);
  }

  async get(agentId: string): Promise<AgentProfile | undefined> {
    const agent = this.agents.get(agentId);
    return agent ? clone(agent) : undefined;
  }

  async list(): Promise<AgentProfile[]> {
    return [...this.agents.values()].map((agent) => clone(agent));
  }

  async recordHeartbeat(agentId: string, heartbeatAt: string): Promise<AgentProfile> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Unknown agent: ${agentId}`);
    }
    const updated: AgentProfile = {
      ...agent,
      lastHeartbeatAt: heartbeatAt,
      status: agent.status === 'Suspended' ? agent.status : 'Active',
      updatedAt: heartbeatAt
    };
    this.agents.set(agentId, clone(updated));
    return clone(updated);
  }

  async setStatus(agentId: string, status: AgentProfile['status']): Promise<AgentProfile> {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Unknown agent: ${agentId}`);
    }
    const updated: AgentProfile = {
      ...agent,
      status,
      updatedAt: new Date().toISOString()
    };
    this.agents.set(agentId, clone(updated));
    return clone(updated);
  }

  async findByKind(kind: AgentProfile['kind']): Promise<AgentProfile[]> {
    return [...this.agents.values()]
      .filter((agent) => agent.kind === kind)
      .map((agent) => clone(agent));
  }
}
