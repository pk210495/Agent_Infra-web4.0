import type { AgentKind } from '../domain/common.js';

export interface AdapterConnectionGuide {
  agentKind: AgentKind;
  displayName: string;
  integrationState: 'stub' | 'planned' | 'ready';
  connectionMode: 'file-backed-state' | 'provider-cli' | 'browser-automation' | 'repo-local-worker';
  requiredEnv: string[];
  setupSteps: string[];
  smokeTest: string;
  notes: string[];
}

export const ADAPTER_CONNECTION_GUIDES: AdapterConnectionGuide[] = [
  {
    agentKind: 'Hermes',
    displayName: 'Hermes',
    integrationState: 'ready',
    connectionMode: 'file-backed-state',
    requiredEnv: [],
    setupSteps: [
      'Provide a writable dataDir when constructing the infrastructure so Hermes can persist memory snapshots, evidence, tasks, missions, and budgets.',
      'Route mission decisions and reminders through the memory service boundary only.',
      'Do not grant Hermes direct production deployment permissions.'
    ],
    smokeTest: 'Create a mission snapshot, record a decision, and confirm the event is appended to memory.',
    notes: ['Hermes is the continuity layer, not a code execution surface.', 'The repository uses file-backed storage by default in createDefaultInfrastructure().']
  },
  {
    agentKind: 'ClaudeCode',
    displayName: 'Claude Code',
    integrationState: 'ready',
    connectionMode: 'provider-cli',
    requiredEnv: ['CLAUDE_CODE_COMMAND'],
    setupSteps: [
      'Configure CLAUDE_CODE_COMMAND to an executable or wrapper that reads one JSON request from stdin and writes one JSON response to stdout.',
      'Optionally set CLAUDE_CODE_ARGS_JSON, CLAUDE_CODE_CWD, and CLAUDE_CODE_TIMEOUT_MS if the wrapper needs fixed args, a working directory, or a custom timeout.',
      'Restrict writes to controlled merge branches during the first integration pass.'
    ],
    smokeTest: 'Request a plan for a scoped task and verify the adapter returns a live-command response.',
    notes: ['Claude Code is the lead engineering adapter and should remain high-trust.', 'The adapter is command-backed, but the command can itself wrap a provider CLI.']
  },
  {
    agentKind: 'Codex',
    displayName: 'Codex',
    integrationState: 'ready',
    connectionMode: 'provider-cli',
    requiredEnv: ['CODEX_COMMAND'],
    setupSteps: [
      'Configure CODEX_COMMAND to an executable or wrapper that follows the adapter JSON stdin/stdout protocol.',
      'Optionally set CODEX_ARGS_JSON, CODEX_CWD, and CODEX_TIMEOUT_MS to pin the workspace and command envelope.',
      'Keep validation and patch output branch-local until review passes.'
    ],
    smokeTest: 'Request an execution pass and confirm the adapter produces a live-command result.',
    notes: ['Codex is the implementation and validation complement to Claude Code.']
  },
  {
    agentKind: 'OpenClaw',
    displayName: 'OpenClaw',
    integrationState: 'ready',
    connectionMode: 'browser-automation',
    requiredEnv: ['OPENCLAW_COMMAND'],
    setupSteps: [
      'Configure OPENCLAW_COMMAND to a browser-orchestration worker that obeys the JSON stdin/stdout contract.',
      'Optionally set OPENCLAW_ARGS_JSON, OPENCLAW_CWD, and OPENCLAW_TIMEOUT_MS to point the worker at the browser runtime.',
      'Constrain OpenClaw to sandboxed workflow execution.',
      'Use it for integration flows, browser checks, and operational automations only.'
    ],
    smokeTest: 'Run a browser workflow and confirm the adapter returns a live-command result.',
    notes: ['OpenClaw is the tool orchestration and integration executor.']
  },
  {
    agentKind: 'Pi',
    displayName: 'Pi',
    integrationState: 'ready',
    connectionMode: 'repo-local-worker',
    requiredEnv: ['PI_COMMAND'],
    setupSteps: [
      'Configure PI_COMMAND to a lightweight repo worker that follows the JSON adapter protocol.',
      'Optionally set PI_ARGS_JSON, PI_CWD, and PI_TIMEOUT_MS to pin the task branch or working directory.',
      'Limit its work to small tactical patches and boilerplate.',
      'Keep the adapter branch-local and low-risk.'
    ],
    smokeTest: 'Request a small patch plan and confirm the adapter responds with a live-command result.',
    notes: ['Pi should stay lightweight and narrowly scoped.']
  },
  {
    agentKind: 'OpenCode',
    displayName: 'OpenCode',
    integrationState: 'ready',
    connectionMode: 'repo-local-worker',
    requiredEnv: ['OPENCODE_COMMAND'],
    setupSteps: [
      'Configure OPENCODE_COMMAND to a repo-local support worker that obeys the JSON stdin/stdout protocol.',
      'Optionally set OPENCODE_ARGS_JSON, OPENCODE_CWD, and OPENCODE_TIMEOUT_MS to target the repository workspace.',
      'Use it for docs, small refactors, and repo-scoped coding assistance.',
      'Keep direct writes confined to the task branch.'
    ],
    smokeTest: 'Request repo-local support output and confirm the adapter returns a live-command result.',
    notes: ['OpenCode is a support worker, not a second lead engineer.']
  }
];

export function listAdapterConnectionGuides(): AdapterConnectionGuide[] {
  return ADAPTER_CONNECTION_GUIDES.map((guide) => ({ ...guide }));
}

export function getAdapterConnectionGuide(agentKind: AgentKind): AdapterConnectionGuide | undefined {
  const guide = ADAPTER_CONNECTION_GUIDES.find((entry) => entry.agentKind === agentKind);
  return guide ? { ...guide } : undefined;
}
