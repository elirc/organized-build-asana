import { createDashboard, createMockWorkspaceData } from "./mockData";
import type { TaskStatus, WorkTask, WorkspaceData } from "./types";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

export async function loadWorkspaceData(): Promise<{ data: WorkspaceData; source: "api" | "mock" }> {
  try {
    const [members, projects, tasks, goals, automations, audit, dashboard] = await Promise.all([
      get("/api/work/members"),
      get("/api/work/projects"),
      get("/api/work/tasks"),
      get("/api/work/goals"),
      get("/api/work/automations"),
      get("/api/work/audit"),
      get("/api/work/dashboard")
    ]);

    return {
      source: "api",
      data: { members, projects, tasks, goals, automations, audit, dashboard }
    };
  } catch {
    return { source: "mock", data: createMockWorkspaceData() };
  }
}

export async function changeTaskStatus(taskId: string, status: TaskStatus): Promise<WorkTask | null> {
  try {
    return await request(`/api/work/tasks/${taskId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
  } catch {
    return null;
  }
}

export function applyLocalStatusChange(data: WorkspaceData, taskId: string, status: TaskStatus): WorkspaceData {
  const tasks = data.tasks.map(task => (task.id === taskId ? { ...task, status, updatedAt: new Date().toISOString() } : task));
  return { ...data, tasks, dashboard: createDashboard(tasks) };
}

async function get(path: string) {
  return request(path, { method: "GET" });
}

async function request(path: string, init: RequestInit) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Role": "Admin",
      ...init.headers
    }
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}
