import { readFile, access } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';

const requiredFiles = [
  'ARCHITECTURE.md',
  'AGENTS.md',
  'QUALITY_GATES.md',
  'ECONOMY.md',
  'HANDOFF_PROTOCOL.md',
  'ADAPTER_CONNECTIONS.md',
  'README.md',
  'DEPLOYMENT_WORKFLOW.md',
  'tsconfig.build.json',
  'docker-compose.infra.yml',
  'docker-compose.agents.yml',
  'docker-compose.sandbox.yml',
  'docker/sandbox/Dockerfile',
  'schemas/mission.schema.json',
  'schemas/task.schema.json',
  'schemas/message.schema.json',
  'schemas/evaluation.schema.json',
  'schemas/agent-registry.schema.json',
  'fixtures/sample-mission.json',
  'fixtures/sample-task-graph.json',
  'fixtures/policy-evaluation-fixture.json',
  'tests/index.mjs',
  'tests/adapter-integration.test.mjs'
];

const taskStatuses = new Set([
  'Drafted',
  'Scoped',
  'Assigned',
  'InProgress',
  'Blocked',
  'Submitted',
  'UnderReview',
  'Verified',
  'Accepted',
  'Merged',
  'Rejected',
  'Archived'
]);

async function fileExists(filePath) {
  await access(filePath, fsConstants.F_OK);
}

async function readJson(filePath) {
  const raw = await readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

async function main() {
  for (const filePath of requiredFiles) {
    await fileExists(filePath);
  }

  const schemaFiles = requiredFiles.filter((filePath) => filePath.endsWith('.json') && filePath.startsWith('schemas/'));
  for (const filePath of schemaFiles) {
    await readJson(filePath);
  }

  const mission = await readJson('fixtures/sample-mission.json');
  const taskGraph = await readJson('fixtures/sample-task-graph.json');
  const policyFixture = await readJson('fixtures/policy-evaluation-fixture.json');

  if (mission.missionId !== taskGraph.missionId) {
    throw new Error(`Mission and task graph IDs do not match: ${mission.missionId} !== ${taskGraph.missionId}`);
  }

  if (mission.taskGraphId && mission.taskGraphId !== taskGraph.graphId) {
    throw new Error(`Mission taskGraphId does not match graphId: ${mission.taskGraphId} !== ${taskGraph.graphId}`);
  }

  if (!Array.isArray(taskGraph.tasks) || taskGraph.tasks.length === 0) {
    throw new Error('Sample task graph must contain at least one task.');
  }

  const taskIds = new Set(taskGraph.tasks.map((task) => task.taskId));
  const missionTaskIds = new Set(mission.taskIds ?? []);

  for (const task of taskGraph.tasks) {
    if (task.missionId !== mission.missionId) {
      throw new Error(`Sample task ${task.taskId} belongs to the wrong mission: ${task.missionId}`);
    }
    if (!taskStatuses.has(task.status)) {
      throw new Error(`Invalid sample task status: ${task.status}`);
    }
  }

  for (const taskId of missionTaskIds) {
    if (!taskIds.has(taskId)) {
      throw new Error(`Mission references unknown taskId: ${taskId}`);
    }
  }

  for (const edge of taskGraph.edges ?? []) {
    if (!taskIds.has(edge.fromTaskId)) {
      throw new Error(`Edge references unknown fromTaskId: ${edge.fromTaskId}`);
    }
    if (!taskIds.has(edge.toTaskId)) {
      throw new Error(`Edge references unknown toTaskId: ${edge.toTaskId}`);
    }
  }

  for (const task of taskGraph.tasks) {
    if (!missionTaskIds.has(task.taskId)) {
      throw new Error(`Task graph contains task not listed on mission: ${task.taskId}`);
    }
  }

  for (const [sectionName, section] of Object.entries(policyFixture)) {
    if (!section || typeof section !== 'object' || Array.isArray(section)) {
      throw new Error(`Policy fixture section ${sectionName} must be an object.`);
    }

    const typedSection = section;
    if (typeof typedSection.reviewerAgentId !== 'string') {
      throw new Error(`Policy fixture section ${sectionName} must define reviewerAgentId.`);
    }
    if (!Array.isArray(typedSection.artifactRefs)) {
      throw new Error(`Policy fixture section ${sectionName} must define artifactRefs.`);
    }
    if (!Array.isArray(typedSection.criteria) || typedSection.criteria.length === 0) {
      throw new Error(`Policy fixture section ${sectionName} must define at least one criterion.`);
    }
    if (!Array.isArray(typedSection.findings)) {
      throw new Error(`Policy fixture section ${sectionName} must define findings.`);
    }
    if (typeof typedSection.recommendation !== 'string') {
      throw new Error(`Policy fixture section ${sectionName} must define recommendation.`);
    }
    if (!Array.isArray(typedSection.evidenceRefs)) {
      throw new Error(`Policy fixture section ${sectionName} must define evidenceRefs.`);
    }
    if (typeof typedSection.notes !== 'string') {
      throw new Error(`Policy fixture section ${sectionName} must define notes.`);
    }
    if (typeof typedSection.benchmarkName !== 'string') {
      throw new Error(`Policy fixture section ${sectionName} must define benchmarkName.`);
    }
  }

  console.log('Validation passed: repository scaffold files are present and sample artifacts are consistent.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
