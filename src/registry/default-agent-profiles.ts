import type { AgentProfile } from '../domain/agent.js';

const DEFAULT_TIMESTAMP = '2026-05-09T00:00:00.000Z';

export function createDefaultAgentProfiles(): AgentProfile[] {
  return [
    {
      agentId: 'agent-hermes',
      displayName: 'Hermes',
      kind: 'Hermes',
      role: 'continuity, state, memory, reminders, and mission tracking',
      trustLevel: 'High',
      status: 'Active',
      modelProvider: 'local',
      modelName: 'hermes-adapter-stub',
      capabilities: [
        {
          name: 'mission continuity',
          description: 'Keeps mission context, decisions, and reminders synchronized.',
          tooling: ['memory', 'ledger', 'state']
        },
        {
          name: 'handoff tracking',
          description: 'Tracks who owns which task and what evidence exists for the handoff.',
          tooling: ['ledger', 'task-graph']
        }
      ],
      permissions: ['read-memory', 'write-memory-metadata', 'append-ledger', 'issue-reminders'],
      writePolicy: 'metadata-only',
      budgetProfile: {
        creditLimit: 500,
        usageClass: 'continuity'
      },
      supportedInterfaces: ['plan', 'summarize', 'heartbeat', 'requestHandoff'],
      createdAt: DEFAULT_TIMESTAMP,
      updatedAt: DEFAULT_TIMESTAMP,
      notes: 'Stub continuity agent. External memory integrations come later.'
    },
    {
      agentId: 'agent-claude-code',
      displayName: 'Claude Code',
      kind: 'ClaudeCode',
      role: 'lead engineering and architecture-aware coding',
      trustLevel: 'High',
      status: 'Active',
      modelProvider: 'anthropic',
      modelName: 'claude-code-adapter-stub',
      capabilities: [
        {
          name: 'architecture-aware coding',
          description: 'Handles codebase-wide planning, refactoring, and implementation.',
          isPrimary: true,
          tooling: ['repo-editing', 'tests', 'commands']
        },
        {
          name: 'review and remediation',
          description: 'Can review tasks against acceptance criteria and suggest fixes.',
          tooling: ['review', 'analysis']
        }
      ],
      permissions: ['branch-edit', 'run-tests', 'review-changes', 'merge-candidate'],
      writePolicy: 'controlled-merge',
      budgetProfile: {
        creditLimit: 1000,
        usageClass: 'lead-engineering',
        creditRate: 1.2
      },
      supportedInterfaces: ['plan', 'execute', 'review', 'summarize', 'estimateCost', 'heartbeat', 'requestHandoff'],
      createdAt: DEFAULT_TIMESTAMP,
      updatedAt: DEFAULT_TIMESTAMP,
      notes: 'Primary architecture-aware coding agent for the first implementation phase.'
    },
    {
      agentId: 'agent-codex',
      displayName: 'Codex',
      kind: 'Codex',
      role: 'implementation, validation, and automation',
      trustLevel: 'High',
      status: 'Active',
      modelProvider: 'openai',
      modelName: 'codex-adapter-stub',
      capabilities: [
        {
          name: 'reproducible implementation',
          description: 'Executes structured code changes and validation workflows.',
          isPrimary: true,
          tooling: ['code-editing', 'validation', 'automation']
        },
        {
          name: 'branch-local verification',
          description: 'Produces validation evidence before handoff.',
          tooling: ['tests', 'lint', 'diff-review']
        }
      ],
      permissions: ['branch-edit', 'run-validation', 'generate-evidence'],
      writePolicy: 'branch-only',
      budgetProfile: {
        creditLimit: 900,
        usageClass: 'implementation',
        creditRate: 1.0
      },
      supportedInterfaces: ['plan', 'execute', 'review', 'summarize', 'estimateCost', 'heartbeat', 'requestHandoff'],
      createdAt: DEFAULT_TIMESTAMP,
      updatedAt: DEFAULT_TIMESTAMP,
      notes: 'Primary implementation and validation agent for the first implementation phase.'
    },
    {
      agentId: 'agent-openclaw',
      displayName: 'OpenClaw',
      kind: 'OpenClaw',
      role: 'browser and tool orchestration, integration workflow execution',
      trustLevel: 'Medium',
      status: 'Idle',
      modelProvider: 'local',
      modelName: 'openclaw-adapter-stub',
      capabilities: [
        {
          name: 'tool orchestration',
          description: 'Executes multi-step workflows across browser and local tools.',
          isPrimary: true,
          tooling: ['browser', 'workflow', 'integration']
        }
      ],
      permissions: ['sandbox-exec', 'browser-control'],
      writePolicy: 'sandbox-only',
      budgetProfile: {
        creditLimit: 400,
        usageClass: 'automation'
      },
      supportedInterfaces: ['plan', 'execute', 'summarize', 'heartbeat', 'requestHandoff'],
      createdAt: DEFAULT_TIMESTAMP,
      updatedAt: DEFAULT_TIMESTAMP,
      notes: 'Future integration worker; currently a stub role in the registry.'
    },
    {
      agentId: 'agent-pi',
      displayName: 'Pi',
      kind: 'Pi',
      role: 'lightweight tactical coding worker',
      trustLevel: 'Medium',
      status: 'Idle',
      modelProvider: 'local',
      modelName: 'pi-adapter-stub',
      capabilities: [
        {
          name: 'small patches',
          description: 'Handles compact, well-scoped implementation work.',
          isPrimary: true,
          tooling: ['patching', 'boilerplate', 'docs']
        }
      ],
      permissions: ['branch-edit', 'docs-edit'],
      writePolicy: 'branch-only',
      budgetProfile: {
        creditLimit: 250,
        usageClass: 'tactical-coding'
      },
      supportedInterfaces: ['plan', 'execute', 'summarize', 'heartbeat', 'requestHandoff'],
      createdAt: DEFAULT_TIMESTAMP,
      updatedAt: DEFAULT_TIMESTAMP,
      notes: 'Lightweight tactical worker for small, low-risk tasks.'
    },
    {
      agentId: 'agent-opencode',
      displayName: 'OpenCode',
      kind: 'OpenCode',
      role: 'repo-local support coding worker',
      trustLevel: 'Medium',
      status: 'Idle',
      modelProvider: 'local',
      modelName: 'opencode-adapter-stub',
      capabilities: [
        {
          name: 'repo-local support',
          description: 'Supports local editing and straightforward implementation tasks.',
          isPrimary: true,
          tooling: ['repo-local-editing', 'docs', 'refactor']
        }
      ],
      permissions: ['branch-edit', 'docs-edit'],
      writePolicy: 'branch-only',
      budgetProfile: {
        creditLimit: 300,
        usageClass: 'repo-support'
      },
      supportedInterfaces: ['plan', 'execute', 'summarize', 'heartbeat', 'requestHandoff'],
      createdAt: DEFAULT_TIMESTAMP,
      updatedAt: DEFAULT_TIMESTAMP,
      notes: 'Repo-local support worker for constrained implementation tasks.'
    }
  ];
}
