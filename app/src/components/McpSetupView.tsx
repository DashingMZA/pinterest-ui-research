// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\McpSetupView.tsx
import { useState } from "react";
import { Check, Copy, Cpu, Terminal } from "lucide-react";
import { STRINGS, type Lang } from "../lib/i18n";
import type { AiClientId } from "../types";

interface McpSetupViewProps {
  lang: Lang;
  bridgeOnline: boolean;
  aiClient: AiClientId;
  onChangeAiClient: (client: AiClientId) => void;
}

const AI_CLIENTS: Array<{ id: AiClientId; label: string; hint: string }> = [
  { id: "antigravity", label: "Antigravity", hint: "Desktop IDE + /pinterest-ui-research" },
  { id: "cursor", label: "Cursor", hint: "Desktop IDE + MCP stdio" },
  { id: "claude_desktop", label: "Claude Desktop", hint: "Desktop app + MCP stdio" },
  { id: "windsurf", label: "Windsurf", hint: "Desktop IDE + MCP stdio" },
  { id: "claude_web", label: "Claude Web", hint: "claude.ai/new" },
  { id: "chatgpt", label: "ChatGPT", hint: "chatgpt.com" },
];

const MCP_CONFIG_JSON = JSON.stringify(
  {
    mcpServers: {
      "pinterest-ui-research": {
        command: "node",
        args: [
          "C:/Users/Admin/.gemini/antigravity/scratch/pinterest-ui-research/mcp-server/dist/index.js",
        ],
        env: {
          PINTEREST_PANEL_BRIDGE_URL: "http://127.0.0.1:47821",
        },
      },
    },
  },
  null,
  2
);

const TOOLS = [
  { name: "pinterest_get_selected_references", desc: "Read every UI reference you selected in this panel, including pendingSpecRequests & saved JSON specs" },
  { name: "pinterest_save_ui_spec", desc: "Save a structured JSON UI design specification (palette, type, spacing, components) back into Selected refs" },
  { name: "pinterest_get_ui_replication_guide", desc: "Return the full Reference-to-Interface Replication Skill (SKILL.md v3.0) & JSON schema" },
  { name: "pinterest_search_ui", desc: "Search Pinterest for UI references and stream results live to this panel" },
  { name: "pinterest_inspect_pin", desc: "Log and inspect a specific pin with the AI's design reasoning" },
  { name: "pinterest_select_reference", desc: "Save a pin with design notes and tags into Selected refs" },
  { name: "pinterest_remove_reference", desc: "Remove a pin from Selected refs" },
  { name: "pinterest_get_boards", desc: "List your authenticated Pinterest boards via API v5" },
  { name: "pinterest_get_session_status", desc: "Check login mode, state path, and recent AI search history" },
  { name: "pinterest://skill/ui-replication-guide", desc: "MCP Resource + handshake instructions & replicate_ui_from_pinterest prompt auto-loaded by AI clients" },
];

export function McpSetupView({
  lang,
  bridgeOnline,
  aiClient,
  onChangeAiClient,
}: McpSetupViewProps) {
  const t = STRINGS[lang];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(MCP_CONFIG_JSON);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-8 py-6">
      <div>
        <h1 className="text-[28px] font-medium leading-[1.15] tracking-tight text-[#ededed]">
          {t.mcpTitle}
        </h1>
        <p className="mt-1 text-[14px] text-[#a1a1a6]">{t.mcpSubtitle}</p>
      </div>

      {/* Connected AI Client Selector */}
      <section className="rounded-[12px] border hairline bg-[#141416] p-5">
        <div className="flex items-center gap-2 text-[14px] font-medium text-[#f4f4f5]">
          <Cpu className="h-4 w-4 text-[#a1a1aa]" strokeWidth={1.5} />
          {lang === "pt" ? "IA conectada ao MCP (destino ao clicar em Enviar para IA)" : "Connected AI client (target for Send to AI)"}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {AI_CLIENTS.map((client) => {
            const active = aiClient === client.id;
            return (
              <button
                key={client.id}
                type="button"
                onClick={() => onChangeAiClient(client.id)}
                className={`flex flex-col items-start rounded-[10px] border p-3 text-left ${
                  active
                    ? "border-[#d92d3a] bg-[#1c1c1f] text-[#f4f4f5]"
                    : "hairline bg-[#0e0e10] text-[#a1a1aa] hover:border-white/15 hover:text-[#f4f4f5]"
                }`}
              >
                <div className="flex w-full items-center justify-between text-[13px] font-medium">
                  <span>{client.label}</span>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-[#d92d3a]" />}
                </div>
                <span className="mt-0.5 text-[11px] text-[#6e6e77]">{client.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bridge health */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[12px] border hairline bg-[#19191b] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#a1a1a6]">
            <span>{t.bridgeCardTitle}</span>
            <span
              className={`h-2 w-2 rounded-full ${
                bridgeOnline ? "bg-[#4cc38a]" : "bg-[#e5484d]"
              }`}
            />
          </div>
          <div className="mt-2 font-mono text-[15px] text-[#ededed]">
            http://127.0.0.1:47821
          </div>
          <div className="mt-1 text-[12px] text-[#85858b]">{t.bridgeCardDesc}</div>
        </div>

        <div className="rounded-[12px] border hairline bg-[#19191b] p-5">
          <div className="text-[13px] text-[#a1a1a6]">{t.stateCardTitle}</div>
          <div className="mt-2 truncate font-mono text-[15px] text-[#ededed]">
            ~/.pinterest-ui-research/state.json
          </div>
          <div className="mt-1 text-[12px] text-[#85858b]">{t.stateCardDesc}</div>
        </div>
      </div>

      {/* JSON snippet */}
      <section className="overflow-hidden rounded-[12px] border hairline bg-[#19191b]">
        <div className="flex items-center justify-between border-b hairline px-4 py-3">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#ededed]">
            <Terminal className="h-4 w-4 text-[#85858b]" strokeWidth={1.5} />
            mcp_config.json
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-8 items-center gap-1.5 rounded-[6px] border hairline bg-[#232325] px-3 text-[12px] font-medium text-[#ededed] hover:bg-[#2a2a2d]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#4cc38a]" strokeWidth={1.5} />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#a1a1a6]" strokeWidth={1.5} />
                {t.copyJson}
              </>
            )}
          </button>
        </div>
        <pre className="overflow-x-auto bg-[#0f0f10] p-4 font-mono text-[12px] leading-relaxed text-[#a1a1a6]">
          {MCP_CONFIG_JSON}
        </pre>
      </section>

      {/* Tool table */}
      <section className="overflow-hidden rounded-[12px] border hairline bg-[#19191b]">
        <div className="border-b hairline px-5 py-3.5 text-[14px] font-medium text-[#ededed]">
          {t.exposedTools}
        </div>
        <div className="divide-y divide-[rgba(237,237,237,0.08)]">
          {TOOLS.map((tool) => (
            <div
              key={tool.name}
              className="flex flex-col justify-between gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <code className="font-mono text-[13px] text-[#ededed]">{tool.name}</code>
              <span className="text-[13px] text-[#a1a1a6]">{tool.desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
