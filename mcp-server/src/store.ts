// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\mcp-server\src\store.ts
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import type { PinItem, ResearchEvent, SelectedReference, SharedState } from "./types.js";

const STATE_DIR = path.join(os.homedir(), ".pinterest-ui-research");
const STATE_FILE = path.join(STATE_DIR, "state.json");
const BRIDGE_URL = process.env.PINTEREST_PANEL_BRIDGE_URL || "http://127.0.0.1:47821";

function defaultState(): SharedState {
  return {
    version: 1,
    auth: {
      connected: false,
      mode: "none",
    },
    events: [],
    selectedReferences: [],
    cachedPins: {},
  };
}

export function ensureStateDir(): void {
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
}

export function readState(): SharedState {
  ensureStateDir();
  if (!fs.existsSync(STATE_FILE)) {
    const initial = defaultState();
    writeState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<SharedState>;
    return {
      version: parsed.version ?? 1,
      auth: parsed.auth ?? { connected: false, mode: "none" },
      events: Array.isArray(parsed.events) ? parsed.events : [],
      selectedReferences: Array.isArray(parsed.selectedReferences) ? parsed.selectedReferences : [],
      cachedPins: parsed.cachedPins && typeof parsed.cachedPins === "object" ? parsed.cachedPins : {},
    };
  } catch {
    return defaultState();
  }
}

export function writeState(state: SharedState): void {
  ensureStateDir();
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tmpFile, STATE_FILE);
}

async function notifyBridge(endpoint: string, payload: unknown): Promise<void> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1200);
    await fetch(`${BRIDGE_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeout);
  } catch {
    // Tauri panel might not be running; state.json remains the source of truth.
  }
}

export async function recordEvent(
  eventInput: Omit<ResearchEvent, "id" | "timestamp">
): Promise<ResearchEvent> {
  const state = readState();
  const event: ResearchEvent = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...eventInput,
  };

  state.events = [event, ...state.events].slice(0, 120);
  if (event.resultsPreview) {
    for (const pin of event.resultsPreview) {
      state.cachedPins[pin.id] = pin;
    }
  }
  writeState(state);
  await notifyBridge("/api/events", event);
  return event;
}

export async function addSelectedReference(
  pin: PinItem,
  selectedBy: "user" | "ai",
  note: string,
  tags: string[],
  uiSpec?: Record<string, unknown>
): Promise<SelectedReference> {
  const state = readState();
  const existing = state.selectedReferences.find((item) => item.id === pin.id);
  const mergedTags = Array.from(new Set([...(pin.tags || []), ...tags])).filter(Boolean);
  const ref: SelectedReference = {
    ...pin,
    tags: mergedTags,
    selectedBy,
    selectedAt: new Date().toISOString(),
    note: note || existing?.note || "",
    uiSpec: uiSpec ?? existing?.uiSpec,
  };

  state.cachedPins[pin.id] = pin;
  state.selectedReferences = [
    ref,
    ...state.selectedReferences.filter(
      (item) => item.id !== pin.id && item.imageUrl !== pin.imageUrl
    ),
  ];
  writeState(state);
  await notifyBridge("/api/references", ref);
  return ref;
}

export async function saveUiSpecForReference(
  pinId: string,
  uiSpec: Record<string, unknown>,
  note?: string,
  tags?: string[]
): Promise<SelectedReference | null> {
  const state = readState();
  const idx = state.selectedReferences.findIndex((item) => item.id === pinId);
  if (idx === -1) {
    const cached = state.cachedPins[pinId];
    if (!cached) return null;
    return addSelectedReference(cached, "ai", note || "", tags || [], uiSpec);
  }
  const current = state.selectedReferences[idx];
  const updated: SelectedReference = {
    ...current,
    note: note !== undefined ? note : current.note,
    tags: tags && tags.length > 0 ? Array.from(new Set([...current.tags, ...tags])) : current.tags,
    uiSpec,
    selectedAt: new Date().toISOString(),
  };
  state.selectedReferences[idx] = updated;
  state.pendingSpecRequests = (state.pendingSpecRequests || []).filter((id) => id !== pinId);
  writeState(state);
  await notifyBridge("/api/references", updated);
  return updated;
}

export async function removeSelectedReference(pinId: string): Promise<boolean> {
  const state = readState();
  const before = state.selectedReferences.length;
  state.selectedReferences = state.selectedReferences.filter((item) => item.id !== pinId);
  const removed = state.selectedReferences.length < before;
  if (removed) {
    writeState(state);
    await notifyBridge("/api/references/remove", { id: pinId });
  }
  return removed;
}

export function getStatePath(): string {
  return STATE_FILE;
}
