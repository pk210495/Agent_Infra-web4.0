import { randomUUID } from 'node:crypto';
import type { TaskGraph, TaskGraphEdge, TaskRecord } from '../../domain/task.js';
import { COMPLETED_DEPENDENCY_STATUSES } from '../policy-engine/policy-engine.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isDependencyComplete(task: TaskRecord): boolean {
  return COMPLETED_DEPENDENCY_STATUSES.includes(task.status);
}

function buildAdjacency(tasks: TaskRecord[]): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const task of tasks) {
    adjacency.set(task.taskId, [...task.dependsOn]);
  }
  return adjacency;
}

function hasCycle(tasks: TaskRecord[]): boolean {
  const adjacency = buildAdjacency(tasks);
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (taskId: string): boolean => {
    if (visited.has(taskId)) {
      return false;
    }
    if (visiting.has(taskId)) {
      return true;
    }
    visiting.add(taskId);
    for (const dependencyId of adjacency.get(taskId) ?? []) {
      if (visit(dependencyId)) {
        return true;
      }
    }
    visiting.delete(taskId);
    visited.add(taskId);
    return false;
  };

  return tasks.some((task) => visit(task.taskId));
}

export class TaskGraphEngine {
  buildGraph(missionId: string, tasks: TaskRecord[]): TaskGraph {
    this.validateGraph(tasks);
    const edges: TaskGraphEdge[] = [];
    for (const task of tasks) {
      for (const dependencyId of task.dependsOn) {
        edges.push({
          fromTaskId: dependencyId,
          toTaskId: task.taskId,
          relation: 'depends-on'
        });
      }
    }

    const timestamp = new Date().toISOString();
    return {
      graphId: `task-graph-${missionId}-${randomUUID()}`,
      missionId,
      createdAt: timestamp,
      updatedAt: timestamp,
      tasks: tasks.map((task) => clone(task)),
      edges
    };
  }

  validateGraph(tasks: TaskRecord[]): void {
    const taskIds = new Set(tasks.map((task) => task.taskId));
    for (const task of tasks) {
      for (const dependencyId of task.dependsOn) {
        if (!taskIds.has(dependencyId)) {
          throw new Error(`Task ${task.taskId} depends on unknown task ${dependencyId}.`);
        }
      }
    }

    if (hasCycle(tasks)) {
      throw new Error('Task graph contains a cycle.');
    }
  }

  topologicalSort(tasks: TaskRecord[]): TaskRecord[] {
    this.validateGraph(tasks);
    const taskMap = new Map(tasks.map((task) => [task.taskId, task] as const));
    const incomingCounts = new Map<string, number>();
    const outgoing = new Map<string, string[]>();

    for (const task of tasks) {
      incomingCounts.set(task.taskId, task.dependsOn.length);
      for (const dependencyId of task.dependsOn) {
        const existing = outgoing.get(dependencyId) ?? [];
        existing.push(task.taskId);
        outgoing.set(dependencyId, existing);
      }
    }

    const queue = [...tasks.filter((task) => (incomingCounts.get(task.taskId) ?? 0) === 0).map((task) => task.taskId)];
    const ordered: TaskRecord[] = [];

    while (queue.length > 0) {
      const nextTaskId = queue.shift();
      if (!nextTaskId) {
        continue;
      }
      const task = taskMap.get(nextTaskId);
      if (!task) {
        continue;
      }
      ordered.push(task);

      for (const dependentId of outgoing.get(nextTaskId) ?? []) {
        const remaining = (incomingCounts.get(dependentId) ?? 0) - 1;
        incomingCounts.set(dependentId, remaining);
        if (remaining === 0) {
          queue.push(dependentId);
        }
      }
    }

    return ordered.map((task) => clone(task));
  }

  getReadyTasks(tasks: TaskRecord[]): TaskRecord[] {
    this.validateGraph(tasks);
    const taskMap = new Map(tasks.map((task) => [task.taskId, task] as const));

    return tasks
      .filter((task) => task.status === 'Scoped')
      .filter((task) => task.dependsOn.every((dependencyId) => isDependencyComplete(taskMap.get(dependencyId)!)))
      .map((task) => clone(task));
  }
}
