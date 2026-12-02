// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\types.ts
export type NavSection = "live" | "explore" | "references" | "account" | "mcp";

export type UiCategory =
  | "all"
  | "dashboard"
  | "mobile"
  | "design system"
  | "landing"
  | "typography"
  | "dark ui";

export interface PinItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  sourceUrl: string;
  author: string;
  boardName?: string;
  dominantColor?: string;
  width?: number;
  height?: number;
  category?: string;
  tags: string[];
  savedAt?: string;
}

export interface SelectedReference extends PinItem {
  selectedBy: "user" | "ai";
  selectedAt: string;
  note: string;
  uiSpec?: Record<string, unknown>;
}

export interface ResearchEvent {
  id: string;
  timestamp: string;
  actor: "ai" | "user";
  action:
    | "search"
    | "inspect_pin"
    | "select_reference"
    | "remove_reference"
    | "list_boards"
    | "auth_update";
  query?: string;
  category?: string;
  resultCount?: number;
  pinId?: string;
  summary: string;
  resultsPreview?: PinItem[];
}

export interface PinterestAuthState {
  connected: boolean;
  mode: "none" | "oauth_token" | "webview_session";
  username?: string;
  accountName?: string;
  avatarUrl?: string;
  accessToken?: string;
  updatedAt?: string;
}

export interface PinterestBoard {
  id: string;
  name: string;
  description: string;
  pinCount: number;
  privacy: string;
}

export type AiClientId =
  | "antigravity"
  | "cursor"
  | "claude_desktop"
  | "windsurf"
  | "claude_web"
  | "chatgpt";

export interface SharedState {
  version: number;
  auth: PinterestAuthState;
  events: ResearchEvent[];
  selectedReferences: SelectedReference[];
  cachedPins: Record<string, PinItem>;
  pendingSpecRequests?: string[];
}

export interface SearchResponse {
  pins: PinItem[];
  source: string;
  query: string;
  nextBookmark?: string | null;
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseUrl: string;
  installerUrl?: string | null;
  releaseNotes: string;
}
