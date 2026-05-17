import type { AgentCapability, AgentKind, AgentStatus, AgentTrustLevel, WritePolicy } from './common.js';

export interface AgentProfile {
  agentId: string;
  displayName: string;
  kind: AgentKind;
  role: string;
  trustLevel: AgentTrustLevel;
  status: AgentStatus;
  modelProvider?: string;
  modelName?: string;
  capabilities: AgentCapability[];
  permissions: string[];
  writePolicy: WritePolicy;
  budgetProfile: {
    creditLimit: number;
    usageClass: string;
    creditRate?: number;
  };
  supportedInterfaces?: string[];
  lastHeartbeatAt?: string;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}
