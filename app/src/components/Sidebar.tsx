// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\Sidebar.tsx
import {
  Activity,
  Bookmark,
  Compass,
  Plug,
  UserCheck,
  User,
} from "lucide-react";
import type { NavSection, PinterestAuthState } from "../types";

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  auth: PinterestAuthState;
  liveCount: number;
  selectedCount: number;
  bridgeOnline: boolean;
}

export function Sidebar({
  active,
  onSelect,
  auth,
  liveCount,
  selectedCount,
  bridgeOnline,
}: SidebarProps) {
  const researchItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof Activity;
    count?: number;
  }> = [
    { id: "live", label: "Live research", icon: Activity, count: liveCount },
    { id: "explore", label: "Explore pins", icon: Compass },
    { id: "references", label: "Selected refs", icon: Bookmark, count: selectedCount },
  ];

  const systemItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof Activity;
  }> = [
    { id: "account", label: "Pinterest account", icon: auth.connected ? UserCheck : User },
    { id: "mcp", label: "MCP connection", icon: Plug },
  ];

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r hairline bg-[#0f0f10] px-4 py-5 select-none">
      {/* Wordmark */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#d92d3a] text-[13px] font-semibold text-white">
            P
          </span>
          <span className="text-[15px] font-medium tracking-tight text-[#ededed]">
            PinScope UI
          </span>
        </div>
        <span
          title={bridgeOnline ? "MCP bridge listening on :47821" : "Bridge offline"}
          className="flex items-center gap-1.5 font-mono text-[11px] text-[#85858b]"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              bridgeOnline ? "bg-[#4cc38a]" : "bg-[#85858b]"
            }`}
          />
          MCP
        </span>
      </div>

      {/* Research group */}
      <div className="mt-6">
        <div className="px-2 pb-2 text-[12px] font-normal text-[#85858b]">
          Research
        </div>
        <nav className="flex flex-col gap-1" aria-label="Research navigation">
          {researchItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[14px] transition-colors duration-150 ${
                  isActive
                    ? "bg-[#232325] text-[#ededed] active-row-highlight"
                    : "text-[#a1a1a6] hover:bg-[#19191b] hover:text-[#ededed]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#ededed]" : "text-[#85858b]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <span className="font-normal">{item.label}</span>
                </span>
                {typeof item.count === "number" && item.count > 0 && (
                  <span className="font-mono text-[12px] tabular-nums text-[#85858b]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* System group */}
      <div className="mt-6">
        <div className="px-2 pb-2 text-[12px] font-normal text-[#85858b]">
          Connections
        </div>
        <nav className="flex flex-col gap-1" aria-label="System navigation">
          {systemItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`flex h-9 w-full items-center justify-between rounded-[8px] px-2.5 text-[14px] transition-colors duration-150 ${
                  isActive
                    ? "bg-[#232325] text-[#ededed] active-row-highlight"
                    : "text-[#a1a1a6] hover:bg-[#19191b] hover:text-[#ededed]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#ededed]" : "text-[#85858b]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <span className="font-normal">{item.label}</span>
                </span>
                {item.id === "account" && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      auth.connected ? "bg-[#4cc38a]" : "bg-[#85858b]/40"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer session card */}
      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={() => onSelect("account")}
          className="flex w-full items-center gap-3 rounded-[10px] border hairline bg-[#141415] p-2.5 text-left transition-colors duration-150 hover:bg-[#19191b]"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#232325] text-[12px] font-medium text-[#ededed]">
            {auth.username ? auth.username.slice(0, 2).toUpperCase() : "PT"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-[#ededed]">
              {auth.connected
                ? auth.accountName || `@${auth.username || "pinterest"}`
                : "Pinterest not linked"}
            </div>
            <div className="truncate text-[12px] text-[#85858b]">
              {auth.connected
                ? auth.mode === "oauth_token"
                  ? "API v5 OAuth"
                  : "Webview session"
                : "Sign in to sync boards"}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}
