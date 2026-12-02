<p align="center">
  <img src="./assets/icon.png" alt="PinScope UI — Pinterest UI Research" width="112" height="112" />
</p>

<h1 align="center">Pinterest UI Research (PinScope UI)</h1>

<p align="center">
  Skill + MCP Server + Tauri v2 Desktop Panel for live AI Pinterest UI research, account sign-in, and visual reference curation.
</p>

---

## Overview

**Pinterest UI Research** connects AI coding agents (Antigravity, Claude Desktop, Cursor, Windsurf, OpenCode) to Pinterest via **Model Context Protocol (MCP)** while giving you a real-time **Tauri v2** desktop workbench to:

- **Watch AI research live** — every query, pin inspection, and reference saved by an AI agent streams immediately to the **Live research** feed over the local bridge (`127.0.0.1:47821`).
- **Sign in with Pinterest** — open a native Tauri v2 Webview login window (`pinterest.com/login/`) or connect an official **Pinterest API v5 OAuth token** to list your boards and search with authenticated limits.
- **Search and curate UI references** — browse Pinterest directly in a dark graphite contact sheet, inspect pins in a detail drawer, annotate design notes and tags, and expose your curated selections straight back to the AI via `pinterest_get_selected_references`.

---

## Architecture

```text
pinterest-ui-research/
├── assets/
│   ├── icon.png          # 512x512 desktop app icon
│   └── icon.svg          # Vector source icon
├── skill/
│   └── SKILL.md          # Agent skill definition (copy to ~/.gemini/config/skills/pinterest-ui-research/)
├── mcp-server/           # Node.js + TypeScript stdio MCP server (@modelcontextprotocol/sdk)
│   └── src/
└── app/                  # Tauri v2 + React 19 + Tailwind CSS v4 + Rust (Axum local bridge)
    ├── src/
    └── src-tauri/
```

Shared state is persisted locally at `~/.pinterest-ui-research/state.json` and synced in real time with the panel's embedded HTTP bridge (`http://127.0.0.1:47821`).

---

## MCP Server Integration

### 1. Build the MCP server

```bash
cd mcp-server
npm install
npm run build
```

### 2. Connect to your AI client

Add the server to your MCP configuration (`mcp_config.json`, `claude_desktop_config.json`, or Cursor MCP settings):

```json
{
  "mcpServers": {
    "pinterest-ui-research": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/pinterest-ui-research/mcp-server/dist/index.js"
      ],
      "env": {
        "PINTEREST_PANEL_BRIDGE_URL": "http://127.0.0.1:47821"
      }
    }
  }
}
```

### Exposed MCP Tools

| Tool | Description |
| --- | --- |
| `pinterest_search_ui` | Search Pinterest for UI references (`query`, `category`, `limit`) and stream results live to the panel |
| `pinterest_inspect_pin` | Inspect a pin's metadata and log the AI's design note to the live feed |
| `pinterest_select_reference` | Bookmark a pin into the shared **Selected refs** board with notes and tags |
| `pinterest_remove_reference` | Remove a pin from the shared reference board |
| `pinterest_get_selected_references` | Fetch all UI references selected by the user or AI in the Tauri panel |
| `pinterest_get_boards` | List the authenticated user's Pinterest boards (requires API v5 OAuth token) |
| `pinterest_get_session_status` | Check Pinterest auth state, shared state path, and recent AI search history |

---

## Building the Tauri v2 Desktop Panel

### Prerequisites

- **Node.js** 20+ and **npm**
- **Rust** toolchain (`rustup`, `cargo`, `rustc`)
- Platform WebView dependencies (Windows WebView2 is preinstalled on Windows 11)

### Development mode

```bash
cd app
npm install
npm run tauri dev
```

### Build executable and installer

```bash
cd app
npm install
npm run tauri build
```

To build specifically the Windows NSIS installer (`.exe`):

```bash
npm run tauri build -- --bundles nsis
```

Build outputs are placed under:
- Executable: `app/src-tauri/target/release/pinterest-ui-research-panel.exe`
- Installers: `app/src-tauri/target/release/bundle/nsis/` (and `bundle/msi/` when WiX is available)

---

## Installing the Agent Skill

Copy `skill/SKILL.md` into your agent's skills directory, for example:

```bash
mkdir -p ~/.gemini/config/skills/pinterest-ui-research
cp skill/SKILL.md ~/.gemini/config/skills/pinterest-ui-research/SKILL.md
```

---

## License

MIT
