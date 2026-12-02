// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\lib\bridge.ts
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  PinItem,
  PinterestBoard,
  SearchResponse,
  SelectedReference,
  SharedState,
  UiCategory,
  UpdateInfo,
} from "../types";

export const BRIDGE_URL = "http://127.0.0.1:47821";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const emptyState: SharedState = {
  version: 1,
  auth: { connected: false, mode: "none" },
  events: [],
  selectedReferences: [],
  cachedPins: {},
};

export async function getSharedState(): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("get_state");
  }
  try {
    const res = await fetch(`${BRIDGE_URL}/api/state`);
    if (res.ok) return (await res.json()) as SharedState;
  } catch {
    // Fallback for standalone browser preview
  }
  return emptyState;
}

export async function searchPinterest(
  query: string,
  category: UiCategory,
  limit = 18,
  bookmark?: string | null,
  excludeIds?: string[]
): Promise<SearchResponse> {
  if (isTauriRuntime()) {
    return invoke<SearchResponse>("search_pinterest", {
      query,
      category,
      limit,
      bookmark: bookmark ?? null,
      excludeIds: excludeIds ?? [],
    });
  }
  throw new Error("Run inside the Tauri v2 desktop app to query Pinterest directly.");
}

export async function clearResearchHistory(): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("clear_research_history");
  }
  return emptyState;
}

export async function toggleSelectReference(
  pin: PinItem,
  note: string,
  tags: string[]
): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("toggle_select_reference", { pin, note, tags });
  }
  return emptyState;
}

export async function updateReferenceNote(
  pinId: string,
  note: string,
  tags: string[]
): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("update_reference_note", { pinId, note, tags });
  }
  return emptyState;
}

export async function removeReference(pinId: string): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("remove_reference", { pinId });
  }
  return emptyState;
}

export async function requestAiUiSpec(pinId: string): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("request_ai_ui_spec", { pinId });
  }
  return emptyState;
}

export async function focusAiClient(clientId: string): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("focus_ai_client", { clientId });
  }
}

export async function openPinterestLoginWindow(): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("open_pinterest_login_window");
    return;
  }
  window.open("https://www.pinterest.com/login/", "_blank", "noopener,noreferrer");
}

export async function openExternalUrl(url: string): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("open_external_url", { url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function saveWebviewLogin(username: string): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("save_webview_login", { username });
  }
  return emptyState;
}

export async function syncPinterestProfile(): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("sync_pinterest_profile");
  }
  return emptyState;
}

export async function connectPinterestToken(accessToken: string): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("connect_pinterest_token", { accessToken });
  }
  return emptyState;
}

export async function fetchPinterestBoards(): Promise<PinterestBoard[]> {
  if (isTauriRuntime()) {
    return invoke<PinterestBoard[]>("fetch_pinterest_boards");
  }
  return [];
}

export async function disconnectPinterest(): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("disconnect_pinterest");
  }
  return emptyState;
}

export async function simulateAiSearch(query: string): Promise<SharedState> {
  if (isTauriRuntime()) {
    return invoke<SharedState>("simulate_ai_search", { query });
  }
  return emptyState;
}

export async function checkGithubUpdate(): Promise<UpdateInfo | null> {
  if (isTauriRuntime()) {
    return invoke<UpdateInfo>("check_github_update");
  }
  return null;
}

export async function downloadAndInstallUpdate(installerUrl: string): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("download_and_install_update", { installerUrl });
  }
}

export async function subscribeStateUpdates(
  onUpdate: (state: SharedState) => void
): Promise<UnlistenFn> {
  if (isTauriRuntime()) {
    return listen<SharedState>("mcp-state-updated", (event) => {
      onUpdate(event.payload);
    });
  }
  return () => {};
}

export function formatReferencesAsPrompt(refs: SelectedReference[]): string {
  if (refs.length === 0) return "No UI references selected.";
  const lines = [
    "# Selected Pinterest UI References",
    "",
    ...refs.flatMap((ref, idx) => [
      `## ${idx + 1}. ${ref.title}`,
      `- Source: ${ref.sourceUrl}`,
      `- Image: ${ref.imageUrl}`,
      `- Author: ${ref.author}`,
      `- Selected by: ${ref.selectedBy}`,
      ref.dominantColor ? `- Dominant tone: ${ref.dominantColor}` : "",
      ref.tags.length > 0 ? `- Tags: ${ref.tags.join(", ")}` : "",
      ref.note ? `- Design note: ${ref.note}` : "",
      "",
    ]),
  ];
  return lines.filter((line, i, arr) => !(line === "" && arr[i - 1] === "")).join("\n");
}
