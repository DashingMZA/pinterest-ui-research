// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\TitleBar.tsx
import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ArrowDownToLine, Copy, Minus, RefreshCw, Square, X } from "lucide-react";
import { isTauriRuntime } from "../lib/bridge";
import type { UpdateInfo } from "../types";

interface TitleBarProps {
  bridgeOnline: boolean;
  activeTitle: string;
  updateInfo: UpdateInfo | null;
  checkingUpdate: boolean;
  installingUpdate: boolean;
  onCheckUpdate: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
}

export function TitleBar({
  bridgeOnline,
  activeTitle,
  updateInfo,
  checkingUpdate,
  installingUpdate,
  onCheckUpdate,
  onInstallUpdate,
}: TitleBarProps) {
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
      className="flex h-10 w-full shrink-0 items-center justify-between border-b hairline bg-[#0f0f10] pl-4 pr-1 select-none"
    >
      {/* Left: brand + active view breadcrumb */}
      <div
        data-tauri-drag-region
        className="flex items-center gap-2.5 text-[13px]"
      >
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

      {/* Right: GitHub updater + telemetry pill + window controls */}
      <div className="flex items-center gap-1">
        {updateInfo?.hasUpdate ? (
          <button
            type="button"
            disabled={installingUpdate}
            onClick={onInstallUpdate}
            title={`Download and install v${updateInfo.latestVersion} from GitHub Releases`}
            className="mr-1.5 flex h-7 items-center gap-1.5 rounded-[6px] bg-[#d92d3a] px-2.5 text-[11px] font-medium text-white btn-primary-highlight hover:bg-[#c42330] disabled:opacity-50"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" strokeWidth={1.5} />
            {installingUpdate ? "Downloading" : `Update v${updateInfo.latestVersion}`}
          </button>
        ) : (
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={onCheckUpdate}
            title={
              updateInfo
                ? `Up to date (v${updateInfo.currentVersion}) — Click to check GitHub Releases`
                : "Check GitHub Releases for updates"
            }
            className="mr-1 flex h-7 items-center gap-1.5 rounded-[6px] border hairline bg-[#141415] px-2 font-mono text-[11px] text-[#85858b] hover:bg-[#232325] hover:text-[#ededed] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3 w-3 ${checkingUpdate ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            <span>v{updateInfo?.currentVersion ?? "1.0.3"}</span>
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
          <span>{bridgeOnline ? "MCP :47821" : "MCP offline"}</span>
        </div>

        <button
          type="button"
          onClick={handleMinimize}
          aria-label="Minimize window"
          title="Minimize"
          className="flex h-8 w-9 items-center justify-center rounded-[6px] text-[#a1a1a6] hover:bg-[#232325] hover:text-[#ededed]"
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleToggleMaximize}
          aria-label={maximized ? "Restore window" : "Maximize window"}
          title={maximized ? "Restore" : "Maximize"}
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
          aria-label="Close window"
          title="Close"
          className="flex h-8 w-9 items-center justify-center rounded-[6px] text-[#a1a1a6] hover:bg-[#d92d3a] hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
