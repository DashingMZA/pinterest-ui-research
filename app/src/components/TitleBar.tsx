// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\TitleBar.tsx
import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowDownToLine,
  Copy,
  Globe,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Square,
  X,
} from "lucide-react";
import { isTauriRuntime } from "../lib/bridge";
import { STRINGS, type Lang } from "../lib/i18n";
import type { UpdateInfo } from "../types";

interface TitleBarProps {
  lang: Lang;
  onToggleLang: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  bridgeOnline: boolean;
  activeTitle: string;
  updateInfo: UpdateInfo | null;
  checkingUpdate: boolean;
  installingUpdate: boolean;
  onCheckUpdate: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
}

export function TitleBar({
  lang,
  onToggleLang,
  sidebarOpen,
  onToggleSidebar,
  bridgeOnline,
  activeTitle,
  updateInfo,
  checkingUpdate,
  installingUpdate,
  onCheckUpdate,
  onInstallUpdate,
}: TitleBarProps) {
  const t = STRINGS[lang];
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    const win = getCurrentWindow();
    void win.isMaximized().then(setMaximized).catch(() => {});

    let unlisten: (() => void) | undefined;
    void win
      .onResized(() => {
        void win.isMaximized().then(setMaximized).catch(() => {});
      })
      .then((fn) => {
        unlisten = fn;
      });

    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleMinimize = async () => {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().minimize();
  };

  const handleToggleMaximize = async () => {
    if (!isTauriRuntime()) return;
    const win = getCurrentWindow();
    await win.toggleMaximize();
    const isMax = await win.isMaximized();
    setMaximized(isMax);
  };

  const handleClose = async () => {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().close();
  };

  return (
    <header
      data-tauri-drag-region
      onDoubleClick={handleToggleMaximize}
      className="flex h-10 w-full shrink-0 items-center justify-between border-b hairline bg-[#0a0a0b] pl-4 pr-1 select-none"
    >
      {/* Left: sidebar toggle + brand + active view breadcrumb */}
      <div
        data-tauri-drag-region
        className="flex items-center gap-2 text-[13px]"
      >
        <button
          type="button"
          onClick={onToggleSidebar}
          title={
            sidebarOpen
              ? lang === "pt"
                ? "Recolher barra lateral"
                : "Collapse sidebar"
              : lang === "pt"
                ? "Expandir barra lateral"
                : "Expand sidebar"
          }
          className="mr-0.5 flex h-7 w-7 items-center justify-center rounded-[6px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
        <span
          data-tauri-drag-region
          className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#d92d3a] text-[11px] font-semibold text-white btn-primary-highlight"
        >
          P
        </span>
        <span
          data-tauri-drag-region
          className="font-medium tracking-tight text-[#ededed]"
        >
          PinScope UI
        </span>
        <span data-tauri-drag-region className="text-[#85858b]/60">
          /
        </span>
        <span data-tauri-drag-region className="text-[#a1a1a6]">
          {activeTitle}
        </span>
      </div>

      {/* Right: Language + GitHub updater + telemetry pill + window controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleLang}
          title={lang === "pt" ? "Switch to English" : "Mudar para Português"}
          className="mr-1 flex h-7 items-center gap-1.5 rounded-[6px] border hairline bg-[#141415] px-2 font-mono text-[11px] text-[#a1a1a6] hover:bg-[#232325] hover:text-[#ededed]"
        >
          <Globe className="h-3 w-3 text-[#85858b]" strokeWidth={1.5} />
          <span>{lang === "pt" ? "PT" : "EN"}</span>
        </button>

        {updateInfo?.hasUpdate ? (
          <button
            type="button"
            disabled={installingUpdate}
            onClick={onInstallUpdate}
            title={`v${updateInfo.latestVersion}`}
            className="mr-1.5 flex h-7 items-center gap-1.5 rounded-[6px] bg-[#d92d3a] px-2.5 text-[11px] font-medium text-white btn-primary-highlight hover:bg-[#c42330] disabled:opacity-50"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" strokeWidth={1.5} />
            {installingUpdate ? t.downloading : `${t.updateBtn} v${updateInfo.latestVersion}`}
          </button>
        ) : (
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={onCheckUpdate}
            title={`v${updateInfo?.currentVersion ?? "1.0.10"}`}
            className="mr-1 flex h-7 items-center gap-1.5 rounded-[6px] border hairline bg-[#141416] px-2 font-mono text-[11px] text-[#85858b] hover:bg-[#1c1c1f] hover:text-[#f4f4f5] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3 w-3 ${checkingUpdate ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            <span>v{updateInfo?.currentVersion ?? "1.0.10"}</span>
          </button>
        )}

        <div
          data-tauri-drag-region
          className="mr-2 hidden items-center gap-1.5 rounded-[6px] border hairline bg-[#141415] px-2 py-0.5 font-mono text-[11px] text-[#85858b] sm:flex"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              bridgeOnline ? "bg-[#4cc38a]" : "bg-[#e5484d]"
            }`}
          />
          <span>{bridgeOnline ? t.mcpOnline : t.mcpOffline}</span>
        </div>

        <button
          type="button"
          onClick={handleMinimize}
          aria-label={t.minimize}
          title={t.minimize}
          className="flex h-8 w-9 items-center justify-center rounded-[6px] text-[#a1a1a6] hover:bg-[#232325] hover:text-[#ededed]"
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleToggleMaximize}
          aria-label={maximized ? t.restore : t.maximize}
          title={maximized ? t.restore : t.maximize}
          className="flex h-8 w-9 items-center justify-center rounded-[6px] text-[#a1a1a6] hover:bg-[#232325] hover:text-[#ededed]"
        >
          {maximized ? (
            <Copy className="h-3.5 w-3.5 -scale-x-100" strokeWidth={1.5} />
          ) : (
            <Square className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
        </button>

        <button
          type="button"
          onClick={handleClose}
          aria-label={t.close}
          title={t.close}
          className="flex h-8 w-9 items-center justify-center rounded-[6px] text-[#a1a1a6] hover:bg-[#d92d3a] hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
