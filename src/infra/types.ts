export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | readonly JsonValue[];
export interface JsonObject {
  readonly [key: string]: JsonValue;
}

export type InferenceSource = "ON_DEVICE" | "IN_CLOUD";
export interface GeneratedResult {
  readonly summary: string;
  readonly keyFindings: readonly string[];
  readonly nextSteps: readonly string[];
  readonly details: readonly string[];
}

export interface ToolRecord {
  readonly input: string;
  readonly recordKind: string | null;
  readonly result: GeneratedResult | null;
  readonly source: InferenceSource | null;
  readonly reviewed: boolean;
  readonly updatedAt: string | null;
}

export interface WorkspaceSnapshot {
  readonly version: 3;
  readonly records: Readonly<Record<string, ToolRecord>>;
  readonly journey: {
    readonly completed: readonly string[];
    readonly activeTool: string;
  };
  readonly updatedAt: string;
}

export interface D1PreparedStatement {
  bind(...values: readonly unknown[]): D1PreparedStatement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface WorkerEnv {
  readonly DB: D1Database;
  readonly ALLOWED_ORIGIN: string;
}
