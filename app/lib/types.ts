// Client-facing shapes of src/engine's types, duplicated on purpose: importing the engine from a client component
// would drag server-only modules (better-sqlite3, node:fs) into the browser bundle.

export interface GeneralSettings {
  workspaceFolder: string | null;
  /** The connected Gmail account results are emailed from; null until one is connected. */
  mailAccount: string | null;
  /** The user's own address, where run results are emailed; empty until set. */
  userEmail: string;
}

export type SshAuthMethod = "password" | "identity";

/** A remote server for the ssh tools; the stored password / key never comes back from the API. */
export interface SshConfig {
  id: string;
  name: string;
  host: string;
  username: string;
  authMethod: SshAuthMethod;
  createdAt: string;
}

export type ToolService = "gmail" | "youtube" | "ssh" | "whisper" | "task" | "agent" | "typesafe" | "kms";

export interface ToolDef {
  service: ToolService;
  name: string;
  description: string;
}

export interface GmailAccountStatus {
  email: string;
}

export interface GmailStatus {
  configured: boolean;
  clientId: string | null;
  accounts: GmailAccountStatus[];
}

export interface YoutubeAccountStatus {
  email: string;
}

export interface YoutubeStatus {
  configured: boolean;
  usesGmailApp: boolean;
  clientId: string | null;
  accounts: YoutubeAccountStatus[];
}

export interface TokenInfo {
  scopes: string[];
  expiresIn: number;
}

// Tasks are tasks/<slug>.yaml files (docs/redesign.md) — see src/engine/definitions.ts and task-runs.ts.

/** An agent step's inline agent: just a model (+ optional thinking). Every agent gets all tools, all MCP servers and all skills. */
export interface AgentDef {
  model: string;
  thinking: string;
}

export type StepDef =
  | { kind: "script"; script: string; params: Record<string, unknown>; timeoutMs: number }
  | { kind: "agent"; agent: AgentDef; instructions: string; instructionsFile?: string; reviews?: number; maxRounds: number; timeoutMs: number };

/** A task step and the herdr + pi commands a run would issue for it (the /simulate endpoint). */
export interface SimulatedStep {
  label: string;
  commands: string[];
}

export interface Simulation {
  runDir: string;
  steps: SimulatedStep[];
  notes: string[];
}

export interface TaskDef {
  slug: string;
  name: string;
  schedule: string | null;
  steps: StepDef[];
}

export type TaskRunStatus = "running" | "completed" | "failed" | "interrupted" | "stopped";
export type StepStatus = "pending" | "running" | "completed" | "failed" | "skipped";

export interface TaskRun {
  id: string;
  taskSlug: string;
  status: TaskRunStatus;
  runDir: string;
  log: string;
  errorMessage: string | null;
  startedAt: string;
  endedAt: string | null;
}

/** A row of the Tasks list. `name` falls back to the slug when the file doesn't parse. */
export interface TaskSummary {
  slug: string;
  name: string;
  schedule: string | null;
  valid: boolean;
  paused: boolean;
  lastRun: Pick<TaskRun, "id" | "status" | "startedAt"> | null;
}

export interface TaskDetail {
  slug: string;
  /** Set only when the file validated. */
  task: TaskDef | null;
  errors: string[];
  paused: boolean;
  /** The file as written. */
  source: string;
}

export interface RunStep {
  runId: string;
  idx: number;
  label: string;
  status: StepStatus;
  note: string;
  outputFile: string;
  startedAt: string | null;
  endedAt: string | null;
  /** The step's output file, when it has one yet. */
  output: string | null;
}

/** A question an agent posted with agent_user_input; the run is parked until the user answers. */
export interface UserQuestion {
  agent: string;
  question: string;
  options: string[];
}

export interface RunDetail {
  run: TaskRun;
  steps: RunStep[];
  /** RUN_DIR/result.md, once written. */
  result: string | null;
  /** RUN_DIR/conversation.md — what agents posted via agent_message / agent_done, once any exists. */
  conversation: string | null;
  /** Set while the run is waiting on agent_user_input. */
  question: UserQuestion | null;
}

export interface ScriptParam {
  description: string;
  required: boolean;
  /** A dropdown hint for the New task form: "gmail-account", "youtube-account", "youtube-playlist" or "ssh-server". */
  source: string;
}

/** A YouTube playlist as the New task form's picker shows it. */
export interface PlaylistSummary {
  id: string;
  title: string;
}

export interface ScriptDef {
  name: string;
  command: string;
  description: string;
  params: Record<string, ScriptParam>;
}

export interface PromptFile {
  name: string;
  content: string;
}

/** A models.yaml entry: a plain `provider/id`, or a local model with an OpenAI-compatible endpoint. */
export interface Model {
  name: string;
  endpoint?: string;
}

/** An mcp.json server as the UI shows it: env values stay server-side, only their names come back. */
export interface McpServerSummary {
  name: string;
  command: string;
  url: string;
  envKeys: string[];
}

export type ReadingListItem = { id: number; url: string; addedAt: string; title: string | null; pdf: string | null; status: "pending" | "saved" | "failed" };
