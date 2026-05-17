import { spawn } from 'node:child_process';
import type {
  AdapterActionResult,
  AdapterCostEstimate,
  AdapterCostInput,
  AdapterExecuteInput,
  AdapterHandoffInput,
  AdapterHeartbeatInput,
  AdapterHeartbeatResult,
  AdapterPlanInput,
  AdapterReviewInput,
  AdapterSummaryInput,
  AgentAdapter
} from '../contracts/adapter.js';
import type { AgentProfile } from '../domain/agent.js';
import type { ArtifactRef, JsonObject, JsonValue } from '../domain/common.js';

export interface LiveCommandAdapterConfig {
  command: string;
  args?: string[];
  cwd?: string;
  timeoutMs?: number;
}

export interface LiveCommandAdapterDefinition {
  agentKind: AgentProfile['kind'];
  adapterId: string;
  runtimeName: string;
  defaultTimeoutMs?: number;
}

export interface ResolvedLiveCommandAdapterConfig {
  command: string;
  args: string[];
  cwd?: string;
  timeoutMs: number;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function parseJsonArray(raw: string | undefined, label: string): string[] | undefined {
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }

  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed) || parsed.some((entry) => typeof entry !== 'string')) {
    throw new Error(`${label} must be a JSON array of strings.`);
  }
  return parsed;
}

function parsePositiveInteger(raw: string | undefined): number | undefined {
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Timeout values must be positive integers. Received: ${raw}`);
  }
  return value;
}

function toObject(value: unknown): JsonObject {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as JsonObject;
  }
  return {};
}

function mergeMetadata(base: unknown, extra: JsonObject = {}): JsonObject {
  return {
    ...toObject(base),
    ...extra
  };
}

function serializeTransportValue(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}

function serializeTransportObject(value: unknown): JsonObject {
  const serialized = serializeTransportValue(value);
  if (serialized && typeof serialized === 'object' && !Array.isArray(serialized)) {
    return serialized as JsonObject;
  }
  throw new Error('Adapter payload serialization produced a non-object request.');
}

function normalizeArtifactRefs(value: unknown): ArtifactRef[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return [];
    }

    const artifact = entry as Record<string, unknown>;
    const kind = artifact.kind;
    const uri = artifact.uri;
    if (typeof kind !== 'string' || typeof uri !== 'string') {
      return [];
    }

    const normalized: ArtifactRef = { kind, uri };
    if (typeof artifact.description === 'string') {
      normalized.description = artifact.description;
    }
    return [normalized];
  });
}

async function runCommand(command: string, args: string[], cwd: string | undefined, timeoutMs: number, input: string): Promise<{ stdout: string; stderr: string }> {
  return await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: process.env,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';
    let settled = false;
    let exitCode: number | null = null;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    const finish = (error?: Error) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timeoutHandle);
      if (error) {
        reject(error);
        return;
      }
      resolve({ stdout, stderr });
    };

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (error) => {
      finish(error instanceof Error ? error : new Error(String(error)));
    });
    child.on('close', (code) => {
      exitCode = code;
      if (code === 0) {
        finish();
        return;
      }
      finish(new Error(`Command ${command} exited with code ${code ?? 'unknown'}${stderr ? `: ${stderr.trim()}` : ''}`));
    });

    child.stdin.end(input);

    timeoutHandle = setTimeout(() => {
      if (exitCode === null) {
        child.kill('SIGKILL');
      }
      finish(new Error(`Command ${command} timed out after ${timeoutMs}ms.`));
    }, timeoutMs);
  });
}

function createRuntimeConfig(definition: LiveCommandAdapterDefinition, config?: LiveCommandAdapterConfig): ResolvedLiveCommandAdapterConfig {
  const command = config?.command ?? process.env[`${definition.runtimeName}_COMMAND`];
  if (!command) {
    throw new Error(`${definition.runtimeName} adapter requires ${definition.runtimeName}_COMMAND or an explicit command configuration.`);
  }

  const args = config?.args ?? parseJsonArray(process.env[`${definition.runtimeName}_ARGS_JSON`], `${definition.runtimeName}_ARGS_JSON`) ?? [];
  const cwd = config?.cwd ?? process.env[`${definition.runtimeName}_CWD`];
  const timeoutMs =
    config?.timeoutMs ??
    parsePositiveInteger(process.env[`${definition.runtimeName}_TIMEOUT_MS`]) ??
    definition.defaultTimeoutMs ??
    120000;

  return {
    command,
    args,
    timeoutMs
  };
}

function parseResponse(raw: string, adapterId: string, action: string): JsonObject {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(`${adapterId} returned an empty response for ${action}.`);
  }

  try {
    const parsed = JSON.parse(trimmed) as JsonObject;
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`${adapterId} returned a non-object response for ${action}.`);
    }
    return parsed;
  } catch (error) {
    throw new Error(`${adapterId} returned invalid JSON for ${action}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export abstract class BaseLiveCommandAgentAdapter implements AgentAdapter {
  readonly agentKind: AgentProfile['kind'];
  readonly adapterId: string;
  protected readonly runtimeName: string;
  private readonly runtimeConfig: ResolvedLiveCommandAdapterConfig;

  constructor(definition: LiveCommandAdapterDefinition, config?: LiveCommandAdapterConfig) {
    this.agentKind = definition.agentKind;
    this.adapterId = definition.adapterId;
    this.runtimeName = definition.runtimeName;
    this.runtimeConfig = createRuntimeConfig(definition, config);
  }

  async plan(input: AdapterPlanInput): Promise<AdapterActionResult> {
    return this.invokeAction('plan', {
      context: input.context,
      goal: input.goal
    });
  }

  async execute(input: AdapterExecuteInput): Promise<AdapterActionResult> {
    return this.invokeAction('execute', {
      context: input.context,
      planSummary: input.planSummary
    });
  }

  async review(input: AdapterReviewInput): Promise<AdapterActionResult> {
    return this.invokeAction('review', {
      context: input.context,
      submissionArtifacts: input.submissionArtifacts,
      evaluation: input.evaluation
    });
  }

  async summarize(input: AdapterSummaryInput): Promise<AdapterActionResult> {
    return this.invokeAction('summarize', {
      context: input.context,
      sessionId: input.sessionId
    });
  }

  async estimateCost(input: AdapterCostInput): Promise<AdapterCostEstimate> {
    const response = await this.invokeAction('estimateCost', {
      context: input.context,
      expectedWorkUnits: input.expectedWorkUnits
    });
    const metadata = toObject(response.metadata);

    const credits = Number(metadata.credits ?? metadata.estimatedCredits ?? input.expectedWorkUnits ?? 1);
    return {
      credits: Number.isFinite(credits) && credits > 0 ? credits : 1,
      rationale: String(metadata.rationale ?? 'Live adapter estimate supplied by the external command.'),
      confidence: Number(metadata.confidence ?? 0.95),
      metadata: mergeMetadata(metadata, {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action: 'estimateCost',
        integrationStatus: 'live-command'
      })
    };
  }

  async heartbeat(input: AdapterHeartbeatInput): Promise<AdapterHeartbeatResult> {
    const response = await this.runAction('heartbeat', {
      agent: input.agent,
      timestamp: input.timestamp
    });
    const metadata = toObject(response.metadata);

    if (typeof response.alive !== 'boolean') {
      throw new Error(`${this.adapterId} heartbeat response must include a boolean alive field.`);
    }

    return {
      alive: response.alive,
      summary: String(response.summary ?? `${this.adapterId} heartbeat acknowledged for ${input.agent.agentId}.`),
      metadata: mergeMetadata(metadata, {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action: 'heartbeat',
        integrationStatus: 'live-command'
      })
    };
  }

  async requestHandoff(input: AdapterHandoffInput): Promise<AdapterActionResult> {
    return this.invokeAction('requestHandoff', {
      context: input.context,
      recipientAgentId: input.recipientAgentId,
      reason: input.reason,
      message: input.message
    });
  }

  protected async invokeAction(action: string, payload: unknown): Promise<AdapterActionResult> {
    const response = await this.runAction(action, payload);
    const metadata = toObject(response.metadata);
    return {
      status: this.normalizeStatus(response.status),
      summary: String(response.summary ?? `${this.adapterId} completed ${action}.`),
      artifacts: normalizeArtifactRefs(response.artifacts),
      evidenceRefs: Array.isArray(response.evidenceRefs) ? response.evidenceRefs.filter((entry): entry is string => typeof entry === 'string') : [],
      metadata: mergeMetadata(metadata, {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action,
        integrationStatus: 'live-command'
      })
    };
  }

  protected async runAction(action: string, payload: unknown): Promise<JsonObject> {
    const request = serializeTransportObject({
      protocol: 'agent-adapter/v1',
      adapterId: this.adapterId,
      agentKind: this.agentKind,
      runtimeName: this.runtimeName,
      action,
      timestamp: new Date().toISOString(),
      payload: clone(payload)
    });

    const { stdout, stderr } = await runCommand(
      this.runtimeConfig.command,
      this.runtimeConfig.args,
      this.runtimeConfig.cwd,
      this.runtimeConfig.timeoutMs,
      `${JSON.stringify(request)}\n`
    );

    const response = parseResponse(stdout, this.adapterId, action);
    if (stderr.trim()) {
      response.stderr = stderr.trim();
    }
    return response;
  }

  protected normalizeStatus(status: unknown): AdapterActionResult['status'] {
    switch (status) {
      case 'ok':
      case 'blocked':
      case 'needs-review':
      case 'stub':
        return status;
      default:
        return 'ok';
    }
  }
}
