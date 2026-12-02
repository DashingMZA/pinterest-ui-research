// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\Sidebar.tsx
import {
  Activity,
  Bookmark,
  Compass,
  Plug,
  Search,
  User,
  UserCheck,
} from "lucide-react";
import { STRINGS, type Lang } from "../lib/i18n";
import type { NavSection, PinterestAuthState } from "../types";

interface SidebarProps {
  lang: Lang;
  active: NavSection;
  onSelect: (section: NavSection) => void;
  auth: PinterestAuthState;
  liveCount: number;
  selectedCount: number;
  bridgeOnline: boolean;
}

export function Sidebar({
  lang,
  active,
  onSelect,
  auth,
  liveCount,
  selectedCount,
  bridgeOnline,
}: SidebarProps) {
  const t = STRINGS[lang];
  const researchItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof Activity;
    count?: number;
  }> = [
    { id: "live", label: t.live, icon: Activity, count: liveCount },
    { id: "explore", label: t.explore, icon: Compass },
    { id: "references", label: t.references, icon: Bookmark, count: selectedCount },
  ];

  const systemItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof Activity;
  }> = [
    { id: "account", label: t.account, icon: auth.connected ? UserCheck : User },
    { id: "mcp", label: t.mcp, icon: Plug },
  ];

  return (
    <aside className="flex h-full w-[256px] shrink-0 flex-col border-r hairline bg-[#0a0a0b] px-3.5 py-4 select-none">
      {/* Quick Search Pill (Slavik reference signature) */}
      <button
        type="button"
        onClick={() => onSelect("explore")}
        className="flex h-9 w-full items-center justify-between rounded-[10px] border hairline bg-[#141416] px-3 text-[13px] text-[#6e6e77] hover:border-white/15 hover:bg-[#1c1c1f] hover:text-[#a1a1aa]"
      >
        <span className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{lang === "pt" ? "Pesquisar..." : "Search..."}</span>
        </span>
        <span className="flex items-center gap-1 font-mono text-[10px]">
          <kbd className="rounded-[4px] border hairline bg-[#0e0e10] px-1.5 py-0.5 text-[#6e6e77]">
            Ctrl
          </kbd>
          <kbd className="rounded-[4px] border hairline bg-[#0e0e10] px-1.5 py-0.5 text-[#6e6e77]">
            K
          </kbd>
        </span>
      </button>

      {/* Platform / Research group */}
      <div className="mt-5">
        <div className="px-2.5 pb-2 text-[11px] font-medium text-[#6e6e77]">
          {t.navResearch}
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
                className={`flex h-9 w-full items-center justify-between rounded-[10px] px-2.5 text-[13.5px] ${
                  isActive
                    ? "bg-[#1c1c1f] text-[#f4f4f5] active-row-highlight"
                    : "text-[#a1a1aa] hover:bg-[#141416] hover:text-[#f4f4f5]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#f4f4f5]" : "text-[#6e6e77]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <span className={isActive ? "font-medium" : "font-normal"}>
                    {item.label}
                  </span>
                </span>
                {typeof item.count === "number" && item.count > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-[#6e6e77]">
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
        <div className="px-2.5 pb-2 text-[11px] font-medium text-[#6e6e77]">
          {t.navConnections}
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
                className={`flex h-9 w-full items-center justify-between rounded-[10px] px-2.5 text-[13.5px] ${
                  isActive
                    ? "bg-[#1c1c1f] text-[#f4f4f5] active-row-highlight"
                    : "text-[#a1a1aa] hover:bg-[#141416] hover:text-[#f4f4f5]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#f4f4f5]" : "text-[#6e6e77]"
                    }`}
                    strokeWidth={1.5}
                  />
                  <span className={isActive ? "font-medium" : "font-normal"}>
                    {item.label}
                  </span>
                </span>
                {item.id === "account" && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      auth.connected ? "bg-[#4ade80]" : "bg-[#6e6e77]/40"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom compact status card (Slavik "What's new?" card silhouette) */}
      <div className="mt-auto flex flex-col gap-3 pt-4">
        <div className="rounded-[12px] border hairline bg-[#141416] p-3.5">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#a1a1aa]">
            <span>{lang === "pt" ? "Status do MCP" : "MCP telemetry"}</span>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                bridgeOnline ? "bg-[#4ade80]" : "bg-[#ef4444]"
              }`}
            />
          </div>
          <ul className="mt-2.5 space-y-1.5 text-[12px] text-[#6e6e77]">
            <li className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-[#6e6e77]" />
              <span className="truncate">
                {lang === "pt" ? "Bridge 127.0.0.1:47821" : "Bridge 127.0.0.1:47821"}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-[#6e6e77]" />
              <span className="tabular-nums">
                {selectedCount}{" "}
                {lang === "pt" ? "referências ativas" : "active references"}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-[#6e6e77]" />
              <span>{lang === "pt" ? "Imagens HD 736px" : "HD 736px pins"}</span>
            </li>
          </ul>
        </div>

        {/* Account footer card */}
        <button
          type="button"
          onClick={() => onSelect("account")}
          className="flex w-full items-center gap-3 rounded-[12px] border hairline bg-[#141416] p-2.5 text-left hover:border-white/15 hover:bg-[#1c1c1f]"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#1c1c1f] text-[12px] font-medium text-[#f4f4f5]">
            {auth.avatarUrl ? (
              <img
                src={auth.avatarUrl}
                alt={auth.username || "Pinterest"}
                className="h-full w-full object-cover"
              />
            ) : auth.username ? (
              auth.username.slice(0, 2).toUpperCase()
            ) : (
              "PT"
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-[#f4f4f5]">
              {auth.connected
                ? auth.accountName || `@${auth.username || "pinterest"}`
                : t.notLinked}
            </div>
            <div className="truncate text-[11.5px] text-[#6e6e77]">
              {auth.connected
                ? auth.mode === "oauth_token"
                  ? t.apiOauth
                  : t.webviewSession
                : t.signInToSync}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}
