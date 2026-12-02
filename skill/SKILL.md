---
name: pinterest-ui-research
description: "Use when researching UI/UX visual references on Pinterest, syncing live AI design searches with the Pinterest UI Research Tauri v2 desktop panel, or pulling user-selected Pinterest UI references via MCP before designing or polishing an interface."
metadata:
  category: design-research
  mcp_server: pinterest-ui-research
  panel: tauri-v2
---

# Pinterest UI Research

Connect AI coding agents to Pinterest UI research through the `pinterest-ui-research` MCP server while giving the user real-time visibility and curation control inside the Tauri v2 desktop panel.

## When to Use

- Before designing a new dashboard, mobile screen, landing page, or component system when visual UI references are needed
- When the user says "pesquise referências de UI no Pinterest", "use minhas referências selecionadas", or "abra o painel do Pinterest"
- When pairing visual research with `/unslop` to ground typography, spacing, layout rhythm, and color restraint in real references

## MCP Connection Setup

Register the local MCP server in your AI client (Antigravity, Claude Desktop, Cursor, Windsurf, or OpenCode):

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

Shared local state is persisted at `~/.pinterest-ui-research/state.json`, so the MCP server and the Tauri v2 panel stay synchronized even when one starts before the other.

## Available MCP Tools

| Tool | Purpose |
| --- | --- |
| `pinterest_search_ui` | Search Pinterest for UI references (`query`, `category`, `limit`). Broadcasts every search live to the Tauri panel. |
| `pinterest_inspect_pin` | Log and inspect metadata of a specific pin (`pin_id`, `reason`). |
| `pinterest_select_reference` | Bookmark a pin into the shared Selected References board with a design `note` and `tags`. |
| `pinterest_remove_reference` | Remove a pin from the Selected References board. |
| `pinterest_get_selected_references` | Fetch all UI references selected by the user or AI in the Tauri panel. |
| `pinterest_get_boards` | List the user's Pinterest boards when authenticated with a Pinterest API v5 OAuth token. |
| `pinterest_get_session_status` | Check Pinterest login state, selected reference count, and recent AI search history. |

## Research Workflow

1. **Check existing user selections first.**
   Call `pinterest_get_selected_references` before running new searches. If the user already curated pins in the Tauri panel, honor their selections and notes as primary visual direction.

2. **Run focused UI queries.**
   Call `pinterest_search_ui` with concrete product and surface terms instead of vague adjectives:
   - Good: `"linear dark sidebar settings ui"`, `"fintech transaction table light ui"`, `"editorial typography grid web"`
   - Bad: `"modern sleek awesome ui"`

3. **Inspect and curate deliberately.**
   Call `pinterest_inspect_pin` with a clear `reason` (for example, `"Checking sidebar row density and hairline contrast"`) so the user can follow your reasoning live in the Tauri panel's **Live research** feed.
   Bookmark only the strongest 2 to 5 references via `pinterest_select_reference` with a concise note explaining *what* to borrow (layout rhythm, density, surface contrast, or type hierarchy — never copying another brand's logo or exact copy).

4. **Translate references into code with craft.**
   Extract structural decisions from the selected references:
   - Spacing grid (4px steps, sidebar width, card padding)
   - Neutral surface ramp and single accent discipline
   - Typography hierarchy (weight restraint, sentence case, `tabular-nums`)
   - One focused visual moment rather than decorative glows or gradients

## Launching the Tauri v2 Desktop Panel

```bash
cd C:/Users/Admin/.gemini/antigravity/scratch/pinterest-ui-research/app
npm install
npm run tauri dev
```

Inside the panel the user can:
- Watch every AI search and pin inspection live on the **Live research** feed
- Sign into Pinterest via the built-in **Pinterest Webview Login** window or connect a **Pinterest API v5 OAuth token**
- Search Pinterest directly in **Explore**, inspect pins, and select UI references that immediately become readable by the AI via `pinterest_get_selected_references`
