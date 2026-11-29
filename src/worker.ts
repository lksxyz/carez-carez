import type { WorkerEnv, WorkspaceSnapshot } from "./infra/types.js";

const WORKSPACE_ID = "workspace";
const WORKSPACE_PATH = "/api/workspace";
const MAX_BODY_BYTES = 256 * 1024;
const MAX_FIELD_LENGTH = 50_000;
const TOOL_IDS = ["explain", "document", "questions"] as const;
const RECORD_KINDS = ["care-instructions", "lab-result", "medication", "medical-bill", "other"] as const;
const VALID_TOOL_IDS: Readonly<Record<string, boolean>> = Object.fromEntries(TOOL_IDS.map((id) => [id, true]));
const VALID_RECORD_KINDS: Readonly<Record<string, boolean>> = Object.fromEntries(RECORD_KINDS.map((id) => [id, true]));
const VALID_INFERENCE_SOURCES: Readonly<Record<string, true>> = { ON_DEVICE: true, IN_CLOUD: true };

interface WorkspaceRow {
  readonly payload: string;
}

interface ApiErrorBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actualKeys = Object.keys(value);
  return (
    actualKeys.length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 100 && value.every((item) => typeof item === "string" && item.length <= 5_000);
}

function isGeneratedResult(value: unknown): boolean {
  return (
    isObject(value) &&
    hasOnlyKeys(value, ["summary", "keyFindings", "nextSteps", "details"]) &&
    typeof value.summary === "string" &&
    value.summary.length <= 5_000 &&
    isStringArray(value.keyFindings) &&
    isStringArray(value.nextSteps) &&
    isStringArray(value.details)
  );
}

function isWorkspaceSnapshot(value: unknown): value is WorkspaceSnapshot {
  if (!isObject(value) || !hasOnlyKeys(value, ["version", "records", "journey", "updatedAt"])) return false;
  const { version, records, journey, updatedAt } = value;
  if (version !== 3 || typeof updatedAt !== "string" || !isObject(records) || !isObject(journey)) return false;
  if (!hasOnlyKeys(journey, ["completed", "activeTool"]) || !Array.isArray(journey.completed) || typeof journey.activeTool !== "string") return false;
  if (!VALID_TOOL_IDS[journey.activeTool] || !journey.completed.every((id) => typeof id === "string" && VALID_TOOL_IDS[id])) return false;
  if (!hasOnlyKeys(records, TOOL_IDS)) return false;

  return TOOL_IDS.every((toolId) => {
    const record = records[toolId];
    if (!isObject(record) || !hasOnlyKeys(record, ["input", "recordKind", "result", "source", "reviewed", "updatedAt"])) return false;
    if (typeof record.input !== "string" || record.input.length > MAX_FIELD_LENGTH || typeof record.reviewed !== "boolean") return false;
    if (toolId === "explain") {
      if (typeof record.recordKind !== "string" || !VALID_RECORD_KINDS[record.recordKind]) return false;
    } else if (record.recordKind !== null) return false;
    if (record.result !== null && !isGeneratedResult(record.result)) return false;
    if (record.source !== null && (typeof record.source !== "string" || !VALID_INFERENCE_SOURCES[record.source])) return false;
    if (record.updatedAt !== null && typeof record.updatedAt !== "string") return false;
    return true;
  });
}

function responseHeaders(request: Request, env: WorkerEnv): Headers {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  });
  const origin = request.headers.get("Origin");

  if (
    origin !== null &&
    env.ALLOWED_ORIGIN !== "*" &&
    origin === env.ALLOWED_ORIGIN
  ) {
    headers.set("Access-Control-Allow-Origin", origin);
  }

  return headers;
}

function jsonResponse(
  request: Request,
  env: WorkerEnv,
  value: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = responseHeaders(request, env);
  headers.set("Content-Type", "application/json; charset=utf-8");
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((headerValue, name) => {
      headers.set(name, headerValue);
    });
  }
  return new Response(JSON.stringify(value), { status, headers });
}

function errorResponse(
  request: Request,
  env: WorkerEnv,
  status: number,
  code: string,
  message: string,
  extraHeaders?: Record<string, string>,
): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return jsonResponse(request, env, body, status, extraHeaders);
}

function parseContentLength(request: Request): number | null {
  const header = request.headers.get("Content-Length");
  if (header === null) return null;
  if (!/^\d+$/.test(header)) {
    throw new ApiError(400, "invalid_content_length", "Invalid Content-Length header.");
  }

  const length = Number(header);
  if (!Number.isSafeInteger(length)) {
    throw new ApiError(400, "invalid_content_length", "Invalid Content-Length header.");
  }
  if (length > MAX_BODY_BYTES) {
    throw new ApiError(413, "payload_too_large", "Request body exceeds 256KB.");
  }
  return length;
}

async function readRequestBody(request: Request): Promise<string> {
  parseContentLength(request);
  if (request.body === null) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    byteLength += value.byteLength;
    if (byteLength > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => undefined);
      throw new ApiError(413, "payload_too_large", "Request body exceeds 256KB.");
    }
    chunks.push(value);
  }

  const body = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(body);
  } catch {
    throw new ApiError(400, "invalid_encoding", "Request body must be valid UTF-8.");
  }
}

async function parseWorkspaceRequest(request: Request): Promise<WorkspaceSnapshot> {
  const contentType = request.headers.get("Content-Type");
  if (contentType?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json") {
    throw new ApiError(
      415,
      "unsupported_media_type",
      "Content-Type must be application/json.",
    );
  }

  const rawBody = await readRequestBody(request);
  let body: unknown;
  try {
    body = JSON.parse(rawBody) as unknown;
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON.");
  }

  if (!isObject(body) || !hasOnlyKeys(body, ["workspace"])) {
    throw new ApiError(
      422,
      "invalid_payload",
      "Request body must contain only a workspace object.",
    );
  }
  if (!isWorkspaceSnapshot(body.workspace)) {
    throw new ApiError(
      422,
      "invalid_workspace",
      "Workspace must contain version 3, three known workflow records, journey state, and an updated timestamp.",
    );
  }

  return body.workspace;
}

async function getWorkspace(request: Request, env: WorkerEnv): Promise<Response> {
  const row = await env.DB.prepare(
    "SELECT payload FROM workspaces WHERE id = ? LIMIT 1",
  )
    .bind(WORKSPACE_ID)
    .first<WorkspaceRow>();

  if (row === null) {
    return jsonResponse(request, env, { workspace: null });
  }

  let workspace: unknown;
  try {
    workspace = JSON.parse(row.payload) as unknown;
  } catch {
    throw new Error("Stored workspace payload is not valid JSON.");
  }
  if (!isWorkspaceSnapshot(workspace)) {
    throw new Error("Stored workspace payload has an invalid shape.");
  }

  return jsonResponse(request, env, { workspace });
}

async function putWorkspace(request: Request, env: WorkerEnv): Promise<Response> {
  const workspace = await parseWorkspaceRequest(request);
  const payload = JSON.stringify(workspace);
  const updatedAt = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO workspaces (id, payload, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       payload = excluded.payload,
       updated_at = excluded.updated_at`,
  )
    .bind(WORKSPACE_ID, payload, updatedAt)
    .run();

  return jsonResponse(request, env, { workspace });
}

async function deleteWorkspace(request: Request, env: WorkerEnv): Promise<Response> {
  await env.DB.prepare("DELETE FROM workspaces WHERE id = ?")
    .bind(WORKSPACE_ID)
    .run();
  return jsonResponse(request, env, { workspace: null });
}

function optionsResponse(request: Request, env: WorkerEnv): Response {
  const origin = request.headers.get("Origin");
  if (
    origin !== null &&
    (env.ALLOWED_ORIGIN === "*" || origin !== env.ALLOWED_ORIGIN)
  ) {
    return errorResponse(
      request,
      env,
      403,
      "origin_not_allowed",
      "Origin is not allowed.",
    );
  }

  const requestedMethod = request.headers.get("Access-Control-Request-Method");
  if (
    requestedMethod !== null &&
    !["GET", "PUT", "DELETE"].includes(requestedMethod.toUpperCase())
  ) {
    return errorResponse(
      request,
      env,
      405,
      "method_not_allowed",
      "Requested method is not allowed.",
      { Allow: "GET, PUT, DELETE, OPTIONS" },
    );
  }

  const requestedHeaders = request.headers.get("Access-Control-Request-Headers");
  if (
    requestedHeaders !== null &&
    requestedHeaders
      .split(",")
      .map((header) => header.trim().toLowerCase())
      .filter((header) => header.length > 0)
      .some((header) => header !== "content-type")
  ) {
    return errorResponse(
      request,
      env,
      403,
      "headers_not_allowed",
      "Requested headers are not allowed.",
    );
  }

  const headers = responseHeaders(request, env);
  headers.set("Access-Control-Allow-Methods", "GET, PUT, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Access-Control-Max-Age", "86400");
  headers.set("Allow", "GET, PUT, DELETE, OPTIONS");
  return new Response(null, { status: 204, headers });
}

const Worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== WORKSPACE_PATH) {
      return errorResponse(request, env, 404, "not_found", "Route not found.");
    }

    try {
      switch (request.method.toUpperCase()) {
        case "OPTIONS":
          return optionsResponse(request, env);
        case "GET":
          return await getWorkspace(request, env);
        case "PUT":
          return await putWorkspace(request, env);
        case "DELETE":
          return await deleteWorkspace(request, env);
        default:
          return errorResponse(
            request,
            env,
            405,
            "method_not_allowed",
            "Method not allowed.",
            { Allow: "GET, PUT, DELETE, OPTIONS" },
          );
      }
    } catch (error) {
      if (error instanceof ApiError) {
        return errorResponse(
          request,
          env,
          error.status,
          error.code,
          error.message,
        );
      }
      return errorResponse(
        request,
        env,
        500,
        "internal_error",
        "An unexpected error occurred.",
      );
    }
  },
};

export default Worker;
