#!/usr/bin/env node
// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\mcp-server\src\index.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  addSelectedReference,
  getStatePath,
  readState,
  recordEvent,
  removeSelectedReference,
  saveUiSpecForReference,
} from "./store.js";
import { fetchUserBoards, searchPinterestUI } from "./pinterest.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_SKILL_PATH = path.resolve(__dirname, "..", "..", "skill", "SKILL.md");

const UI_REPLICATION_INSTRUCTIONS = `You are connected to PinScope UI via the pinterest-ui-research MCP server.
Mission: create and faithfully replicate production UI/UX interfaces from Pinterest visual references curated by the user.

Mandatory workflow:
1. Always call pinterest_get_selected_references first to read user-selected references, notes, pendingSpecRequests, and existing uiSpec JSON.
2. If a selected reference lacks a uiSpec (or is in pendingSpecRequests), visually dissect its exact palette, lighting/specular rims, typography scale, 4px spacing grid, nested radii, component anatomy, states, and motion, then call pinterest_save_ui_spec to save the structured JSON blueprint back into PinScope UI.
3. When building UI code, reproduce the reference's exact surface hierarchy, proportions, alignment, and craft with zero generic AI slop (no purple gradients, no neon glows, no emojis as UI icons, sentence case, tabular-nums).
4. Call pinterest_get_ui_replication_guide for the complete Reference-to-Interface Replication Skill & JSON schema.`;

function loadSkillGuide(): string {
  try {
    if (fs.existsSync(REPO_SKILL_PATH)) {
      return fs.readFileSync(REPO_SKILL_PATH, "utf8");
    }
  } catch {
    // fallback below
  }
  return UI_REPLICATION_INSTRUCTIONS;
}

const server = new McpServer(
  {
    name: "pinterest-ui-research",
    version: "1.1.0",
  },
  {
    instructions: UI_REPLICATION_INSTRUCTIONS,
  }
);

server.resource(
  "ui-replication-guide",
  "pinterest://skill/ui-replication-guide",
  {
    description: "Complete Reference-to-Interface Replication Skill & JSON UI Spec schema for AI agents",
    mimeType: "text/markdown",
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: "text/markdown",
        text: loadSkillGuide(),
      },
    ],
  })
);

server.prompt(
  "replicate_ui_from_pinterest",
  "Pull selected Pinterest UI references from PinScope UI, save structured JSON UI specs, and replicate the interface faithfully in code.",
  {
    target_framework: z
      .string()
      .optional()
      .describe("Target stack, e.g. React + Tailwind, HTML/CSS, SwiftUI, Flutter"),
  },
  async ({ target_framework }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `${UI_REPLICATION_INSTRUCTIONS}\n\nTarget stack: ${target_framework || "React + Tailwind CSS"}.\nStart by calling pinterest_get_selected_references and pinterest_get_ui_replication_guide.`,
        },
      },
    ],
  })
);

server.tool(
  "pinterest_get_ui_replication_guide",
  "Return the full Reference-to-Interface Replication Skill (SKILL.md v3.0) and JSON UI Spec schema so the AI knows all visual craft and replication rules.",
  {},
  async () => ({
    content: [
      {
        type: "text",
        text: loadSkillGuide(),
      },
    ],
  })
);

server.tool(
  "pinterest_search_ui",
  "Search Pinterest for UI design references and broadcast the search live to the Tauri v2 research panel.",
  {
    query: z.string().min(1).describe("UI search query, e.g. 'linear dark dashboard sidebar' or 'fintech mobile card'"),
    category: z
      .enum(["all", "dashboard", "mobile", "design system", "landing", "typography", "dark ui"])
      .optional()
      .default("all")
      .describe("Optional UI focus category"),
    limit: z.number().int().min(1).max(30).optional().default(12).describe("Number of pins to return"),
  },
  async ({ query, category, limit }) => {
    const state = readState();
    try {
      const { pins, source } = await searchPinterestUI(query, state.auth, { category, limit });
      await recordEvent({
        actor: "ai",
        action: "search",
        query,
        category,
        resultCount: pins.length,
        summary: `Searched "${query}" (${pins.length} pins via ${source === "pinterest_api_v5" ? "Pinterest API v5" : "Pinterest public"})`,
        resultsPreview: pins.slice(0, 8),
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                query,
                category,
                source,
                count: pins.length,
                pins,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await recordEvent({
        actor: "ai",
        action: "search",
        query,
        category,
        resultCount: 0,
        summary: `Search failed for "${query}": ${message}`,
      });

      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Pinterest search failed for "${query}": ${message}. Ensure the user is connected in the Pinterest UI Research panel or check network access.`,
          },
        ],
      };
    }
  }
);

server.tool(
  "pinterest_inspect_pin",
  "Inspect a specific Pinterest pin from the research cache and log the inspection to the live Tauri panel.",
  {
    pin_id: z.string().min(1).describe("Pinterest pin ID returned by pinterest_search_ui"),
    reason: z.string().optional().describe("Short note on what UI detail the AI is analyzing"),
  },
  async ({ pin_id, reason }) => {
    const state = readState();
    const pin =
      state.cachedPins[pin_id] ||
      state.selectedReferences.find((ref) => ref.id === pin_id);

    if (!pin) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Pin ${pin_id} not found in local research cache. Run pinterest_search_ui first.`,
          },
        ],
      };
    }

    await recordEvent({
      actor: "ai",
      action: "inspect_pin",
      pinId: pin_id,
      summary: reason ? `Inspected "${pin.title}" — ${reason}` : `Inspected "${pin.title}"`,
      resultsPreview: [pin],
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(pin, null, 2),
        },
      ],
    };
  }
);

server.tool(
  "pinterest_select_reference",
  "Save a Pinterest pin into the shared Selected UI References board visible in the Tauri v2 panel.",
  {
    pin_id: z.string().min(1).describe("Pin ID to bookmark as a UI reference"),
    note: z.string().optional().default("").describe("Design note explaining why this reference was selected"),
    tags: z.array(z.string()).optional().default([]).describe("Optional UI tags such as spacing, sidebar, typography"),
  },
  async ({ pin_id, note, tags }) => {
    const state = readState();
    const pin = state.cachedPins[pin_id];
    if (!pin) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Pin ${pin_id} not found in cache. Search Pinterest first with pinterest_search_ui.`,
          },
        ],
      };
    }

    const saved = await addSelectedReference(pin, "ai", note, tags);
    await recordEvent({
      actor: "ai",
      action: "select_reference",
      pinId: pin.id,
      summary: `Selected reference "${pin.title}"${note ? ` — ${note}` : ""}`,
      resultsPreview: [pin],
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(saved, null, 2),
        },
      ],
    };
  }
);

server.tool(
  "pinterest_save_ui_spec",
  "Save a structured JSON UI design specification (colors, typography, spacing, layout, components, motion) onto a selected Pinterest reference so it persists in PinScope UI for reuse.",
  {
    pin_id: z.string().min(1).describe("Pin ID of the selected reference"),
    ui_spec: z
      .record(z.unknown())
      .describe("Structured JSON UI specification extracted from the reference image"),
    note: z.string().optional().describe("Optional concise summary note"),
    tags: z.array(z.string()).optional().describe("Optional design tags"),
  },
  async ({ pin_id, ui_spec, note, tags }) => {
    const saved = await saveUiSpecForReference(pin_id, ui_spec, note, tags);
    if (!saved) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Pin ${pin_id} not found in selected references or cache. Call pinterest_get_selected_references first.`,
          },
        ],
      };
    }

    await recordEvent({
      actor: "ai",
      action: "select_reference",
      pinId: saved.id,
      summary: `Saved AI JSON UI spec for "${saved.title}"`,
      resultsPreview: [saved],
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(saved, null, 2),
        },
      ],
    };
  }
);

server.tool(
  "pinterest_remove_reference",
  "Remove a pin from the shared Selected UI References board.",
  {
    pin_id: z.string().min(1).describe("Pin ID to remove"),
  },
  async ({ pin_id }) => {
    const removed = await removeSelectedReference(pin_id);
    if (removed) {
      await recordEvent({
        actor: "ai",
        action: "remove_reference",
        pinId: pin_id,
        summary: `Removed reference ${pin_id}`,
      });
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ pin_id, removed }),
        },
      ],
    };
  }
);

server.tool(
  "pinterest_get_selected_references",
  "Read all UI references currently selected by the user or AI in the Pinterest UI Research Tauri panel.",
  {},
  async () => {
    const state = readState();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              count: state.selectedReferences.length,
              pendingSpecRequests: state.pendingSpecRequests ?? [],
              references: state.selectedReferences,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "pinterest_get_boards",
  "List the authenticated user's Pinterest boards (requires Pinterest API v5 OAuth token in the panel).",
  {},
  async () => {
    const state = readState();
    if (!state.auth.accessToken && !process.env.PINTEREST_ACCESS_TOKEN) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                connected: state.auth.connected,
                mode: state.auth.mode,
                boards: [],
                message:
                  "Connect a Pinterest API v5 OAuth token in the Pinterest Account tab of the Tauri panel to list private/public boards.",
              },
              null,
              2
            ),
          },
        ],
      };
    }

    const boards = await fetchUserBoards(state.auth);
    await recordEvent({
      actor: "ai",
      action: "list_boards",
      resultCount: boards.length,
      summary: `Fetched ${boards.length} Pinterest boards`,
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ count: boards.length, boards }, null, 2),
        },
      ],
    };
  }
);

server.tool(
  "pinterest_get_session_status",
  "Check Pinterest login state, shared state file path, and recent AI research activity.",
  {},
  async () => {
    const state = readState();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              stateFile: getStatePath(),
              auth: {
                connected: state.auth.connected,
                mode: state.auth.mode,
                username: state.auth.username,
                accountName: state.auth.accountName,
              },
              selectedCount: state.selectedReferences.length,
              recentEvents: state.events.slice(0, 10),
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("pinterest-ui-research-mcp fatal error:", err);
  process.exit(1);
});
