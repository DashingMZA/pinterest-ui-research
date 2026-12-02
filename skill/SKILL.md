---
name: pinterest-ui-research
description: "Use when researching UI/UX visual references on Pinterest, connecting to the pinterest-ui-research MCP server, reading user-selected Pinterest UI references from PinScope UI, writing structured JSON UI design specifications back to PinScope UI via pinterest_save_ui_spec, or building pixel-faithful, production-grade interfaces grounded in real Pinterest references."
metadata:
  category: design-research
  mcp_server: pinterest-ui-research
  panel: tauri-v2
  version: "2.0.0"
---

# Pinterest UI Research & Visual Design System Skill

This skill connects AI coding agents to **PinScope UI** (Tauri v2 desktop workbench) over the **`pinterest-ui-research` MCP server**, enabling **bidirectional UI research**:

1. **Read** real Pinterest UI references curated by the user (or search Pinterest live while the user watches in real time).
2. **Analyze** each reference visually and structurally across 8 design axes (surface ramp, accent discipline, typography, 4px spacing grid, layout shell, component anatomy, states, and motion).
3. **Write back** a structured **JSON UI Specification** directly into PinScope UI (`pinterest_save_ui_spec`) so the user can inspect, reuse, and share that exact UI blueprint across future chats and projects.
4. **Build** production interfaces that reproduce the reference's craft without AI slop.

---

## MCP Connection Setup

Add to Antigravity, Claude Desktop, Cursor, Windsurf, or OpenCode MCP config:

```json
{
  "mcpServers": {
    "pinterest-ui-research": {
      "command": "node",
      "args": [
        "C:/Users/Admin/.gemini/antigravity/scratch/pinterest-ui-research/mcp-server/dist/index.js"
      ],
      "env": {
        "PINTEREST_PANEL_BRIDGE_URL": "http://127.0.0.1:47821"
      }
    }
  }
}
```

- Shared state file: `~/.pinterest-ui-research/state.json`
- Live desktop bridge: `http://127.0.0.1:47821`

---

## Exposed MCP Tools

| Tool | Purpose |
| --- | --- |
| `pinterest_get_selected_references` | **Call first.** Reads all UI references selected by the user in PinScope UI, including any saved `uiSpec` JSON and design notes. |
| `pinterest_save_ui_spec` | **Bidirectional write-back.** Saves a structured JSON UI design specification (`ui_spec`), summary `note`, and `tags` directly onto a selected reference inside PinScope UI. |
| `pinterest_search_ui` | Searches Pinterest for UI references (`query`, `category`, `limit`) and streams results live to the panel. |
| `pinterest_inspect_pin` | Logs pin inspection and design reasoning live to PinScope UI. |
| `pinterest_select_reference` | Bookmarks a discovered pin into the shared Selected References board. |
| `pinterest_remove_reference` | Removes a pin from the Selected References board. |
| `pinterest_get_boards` | Lists the authenticated user's Pinterest boards (API v5 OAuth). |
| `pinterest_get_session_status` | Checks Pinterest auth state, selected count, and recent AI search history. |

---

## Mandatory Bidirectional Workflow

### Step 1 — Pull User Selections First
Always call `pinterest_get_selected_references` before searching or designing. If the user already selected a reference in PinScope UI:
- Inspect its `imageUrl`, `dominantColor`, `tags`, `note`, and existing `uiSpec`.
- If `uiSpec` already exists, use it directly as the design contract.
- If `uiSpec` is missing, visually inspect the reference image and generate the full JSON specification below.

### Step 2 — Extract & Save Structured JSON UI Spec (`pinterest_save_ui_spec`)
When analyzing a selected UI reference, ALWAYS call `pinterest_save_ui_spec` with this exact JSON schema so the user keeps a reusable design blueprint inside PinScope UI:

```json
{
  "referenceName": "Short descriptive title",
  "styleDirection": {
    "character": ["obsidian", "minimal", "tactile"],
    "theme": "dark",
    "density": "compact | balanced | spacious",
    "signatureDetail": "One distinctive craft detail unique to this UI"
  },
  "palette": {
    "surfaceDeep": "#0a0a0b",
    "surfacePage": "#0e0e10",
    "surfaceCard": "#141416",
    "surfaceRaised": "#1c1c1f",
    "borderHairline": "rgba(255,255,255,0.065)",
    "textPrimary": "#f4f4f5",
    "textSecondary": "#a1a1aa",
    "textMuted": "#6e6e77",
    "accent": "#d92d3a",
    "semanticPositive": "#4ade80",
    "semanticNegative": "#ef4444"
  },
  "typography": {
    "interfaceFamily": "Inter",
    "monoFamily": "JetBrains Mono",
    "weights": [400, 500, 600],
    "scale": {
      "pageTitle": "24px / 1.2 / 500",
      "sectionTitle": "15px / 1.3 / 500",
      "body": "13.5px / 1.5 / 400",
      "meta": "12px / 1.3 / 400 tabular-nums"
    },
    "rules": ["Sentence case everywhere", "No 700-900 heavy headings", "tabular-nums for all metrics"]
  },
  "layout": {
    "shell": "Collapsible left rail (256px expanded / 64px icon-only) + fluid main canvas",
    "spacingGrid": "4px base scale (8, 12, 16, 20, 24, 32)",
    "radii": {
      "control": "8px",
      "card": "14px",
      "panel": "16px",
      "badge": "6px"
    }
  },
  "components": [
    {
      "name": "Component name",
      "anatomy": "Exact structure, padding, borders, and alignment",
      "states": "Default, hover, active, focus, and loading skeleton behavior"
    }
  ],
  "motion": {
    "easing": "cubic-bezier(0.22, 1, 0.36, 1)",
    "feedbackDuration": "160ms",
    "entranceDuration": "280ms",
    "rules": ["Press scale 0.97", "No bounce/looping animations", "Animate only opacity/transform/color"]
  },
  "implementationChecklist": [
    "Exact actionable step 1",
    "Exact actionable step 2"
  ]
}
```

### Step 3 — Production UI Engineering Rules (Anti-Slop + UI Pro)
When implementing interfaces from Pinterest references:
- **Neutral Chrome, Rich Content:** Keep navigation, backgrounds, and borders on one low-saturation neutral ramp. Reserve the single brand accent for primary actions, active selections, and key states.
- **Zero AI Slop:** No purple-to-blue gradients, no gradient text, no neon glows, no glossy floating blobs, no emojis as UI icons, no `animate-pulse` on non-live elements, no uppercase wide-tracked labels.
- **4px Spacing & Alignment Discipline:** All heights, gaps, and paddings sit on the 4px grid. Icons use one consistent stroke set (`lucide-react`, 16px, `strokeWidth={1.5}`) aligned in one column.
- **Nested Border Radii:** `innerRadius = max(4, outerRadius - padding)`.
- **Desktop Native Ergonomics:** Disable accidental text selection on UI chrome (`user-select: none`, re-enabled in inputs/code), provide tactile press feedback (`scale(0.97)`), and show obsidian loading skeletons instead of blank flashes.
- **Accessible Contrast:** Every text/background and button/text pair must meet WCAG AA (`>= 4.5:1`).
