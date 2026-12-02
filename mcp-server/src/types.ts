// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\mcp-server\src\types.ts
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
  action: "search" | "inspect_pin" | "select_reference" | "remove_reference" | "list_boards" | "auth_update";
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
  sessionCookie?: string;
  csrfToken?: string;
  updatedAt?: string;
}

export interface SharedState {
  version: number;
  auth: PinterestAuthState;
  events: ResearchEvent[];
  selectedReferences: SelectedReference[];
  cachedPins: Record<string, PinItem>;
  pendingSpecRequests?: string[];
}
