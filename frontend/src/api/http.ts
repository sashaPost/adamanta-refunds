import type { ApiProblem } from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ApiProblem | null;

  constructor(status: number, message: string, problem: ApiProblem | null) {
    super(message);
    this.status = status;
    this.problem = problem;
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${escapeRegExp(name)}=([^;]*)`)  );
  return match ? decodeURIComponent(match[1]) : null;
}

function csrfHeader(): Record<string, string> {
  const token = getCookie("csrftoken");
  return token ? { "X-CSRFToken": token } : {};
}

async function safeJson(res: Response): Promise<ApiProblem | null> {
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) return null;
  try {
    return (await res.json()) as ApiProblem;
  } catch {
    return null;
  }
}

export async function http<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const method = (init?.method || "GET").toUpperCase();
  const isUnsafe = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

  const headers = new Headers(init?.headers || {});
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (isUnsafe && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (isUnsafe) {
    for (const [k, v] of Object.entries(csrfHeader())) headers.set(k, v);
  }

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    const problem = await safeJson(res);
    const detail =
      problem && typeof problem === "object" && "detail" in problem
        ? String((problem as any).detail)
        : res.statusText || `HTTP ${res.status}`;
    throw new ApiError(res.status, detail, problem);
  }

  // 204 / empty response
  if (res.status === 204) return undefined as T;

  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    // Best-effort: tolerate non-JSON (should not happen for our API)
    return (await res.text()) as unknown as T;
  }
  return (await res.json()) as T;
}

export async function httpOptions(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  return fetch(input, {
    ...init,
    method: "OPTIONS",
    credentials: "include",
  });
}
