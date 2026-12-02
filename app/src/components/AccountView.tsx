// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\AccountView.tsx
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LayoutGrid,
  LogIn,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { openExternalUrl } from "../lib/bridge";
import { STRINGS, type Lang } from "../lib/i18n";
import type { PinterestAuthState, PinterestBoard } from "../types";

interface AccountViewProps {
  lang: Lang;
  auth: PinterestAuthState;
  boards: PinterestBoard[];
  onOpenWebviewLogin: () => Promise<void>;
  onSyncProfile: () => Promise<void>;
  onSaveWebviewSession: (username: string) => Promise<void>;
  onConnectToken: (token: string) => Promise<void>;
  onRefreshBoards: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function AccountView({
  lang,
  auth,
  boards,
  onOpenWebviewLogin,
  onSyncProfile,
  onSaveWebviewSession,
  onConnectToken,
  onRefreshBoards,
  onDisconnect,
}: AccountViewProps) {
  const t = STRINGS[lang];
  const [token, setToken] = useState("");
  const [webviewUsername, setWebviewUsername] = useState(auth.username ?? "");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (auth.username) setWebviewUsername(auth.username);
  }, [auth.username]);

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onConnectToken(token.trim());
      setToken("");
      setStatusMsg(
        lang === "pt"
          ? "Conta Pinterest API v5 verificada e sincronizada com o MCP."
          : "Pinterest API v5 account verified and synced with MCP."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleWebviewConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webviewUsername.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onSaveWebviewSession(webviewUsername.trim());
      setStatusMsg(
        lang === "pt"
          ? "Nome de usuário salvo na sessão."
          : "Pinterest handle saved to session."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-tight text-[#ededed]">
            {t.accountTitle}
          </h1>
          <p className="mt-1 text-[14px] text-[#a1a1a6]">{t.accountSubtitle}</p>
        </div>

        {auth.connected && (
          <div className="flex items-center gap-2">
            {auth.mode === "webview_session" && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setErrorMsg(null);
                  setStatusMsg(null);
                  try {
                    await onSyncProfile();
                    setStatusMsg(
                      lang === "pt"
                        ? "Perfil sincronizado com sua conta Pinterest."
                        : "Profile synced with your Pinterest account."
                    );
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : String(err));
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#141416] px-3.5 text-[13px] font-medium text-[#f4f4f5] hover:bg-[#1c1c1f] disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#a1a1aa]" strokeWidth={1.5} />
                {lang === "pt" ? "Puxar usuário" : "Sync profile"}
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await onDisconnect();
                await onOpenWebviewLogin();
              }}
              className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#141416] px-3.5 text-[13px] font-medium text-[#f4f4f5] hover:bg-[#1c1c1f]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#a1a1aa]" strokeWidth={1.5} />
              {lang === "pt" ? "Trocar conta" : "Switch account"}
            </button>
            <button
              type="button"
              onClick={onDisconnect}
              className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#141416] px-3.5 text-[13px] font-medium text-[#ef4444] hover:bg-[#1c1c1f]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              {t.disconnect}
            </button>
          </div>
        )}
      </div>

      {/* Current status banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border hairline bg-[#19191b] p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[10px] bg-[#232325] text-[14px] font-medium text-[#ededed]">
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
          <div>
            <div className="flex items-center gap-2 text-[15px] font-medium text-[#ededed]">
              {auth.connected ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#4cc38a]" strokeWidth={1.5} />
                  <span>{auth.accountName || `@${auth.username}`}</span>
                </>
              ) : (
                <span>{t.notSignedIn}</span>
              )}
            </div>
            <div className="mt-0.5 text-[13px] text-[#85858b]">
              {auth.connected
                ? auth.mode === "oauth_token"
                  ? t.connectedOauthDesc
                  : t.connectedWebviewDesc
                : t.notSignedDesc}
            </div>
          </div>
        </div>
        {auth.connected && auth.mode === "oauth_token" && (
          <button
            type="button"
            onClick={onRefreshBoards}
            className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#232325] px-3.5 text-[13px] text-[#ededed] hover:bg-[#2a2a2d]"
          >
            <RefreshCw className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            {t.refreshBoards}
          </button>
        )}
      </div>

      {statusMsg && (
        <div className="rounded-[10px] border border-[#4cc38a]/30 bg-[#4cc38a]/10 px-4 py-3 text-[13px] text-[#ededed]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-[13px] text-[#ededed]">
          {errorMsg}
        </div>
      )}

      {/* Two login methods */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Method 1: Native Tauri Webview Login with Auto-Capture */}
        <section className="flex flex-col rounded-[12px] border hairline bg-[#19191b] p-6">
          <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#ededed]">
            <LogIn className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            {t.interactiveTitle}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#a1a1a6]">
            {t.interactiveBody}
          </p>

          <div className="mt-5">
            <button
              type="button"
              onClick={onOpenWebviewLogin}
              className="flex h-9 items-center gap-2 rounded-[8px] bg-[#d92d3a] px-4 text-[13px] font-medium text-white btn-primary-highlight hover:bg-[#c42330]"
            >
              <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
              {t.openLoginBtn}
            </button>
          </div>

          <form onSubmit={handleWebviewConfirm} className="mt-6 border-t hairline pt-5">
            <label className="block text-[12px] text-[#85858b]">
              {t.manualOverrideLabel}
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={webviewUsername}
                onChange={(e) => setWebviewUsername(e.target.value)}
                placeholder="@username"
                className="h-9 flex-1 rounded-[8px] border hairline bg-[#141415] px-3 text-[13px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !webviewUsername.trim()}
                className="h-9 rounded-[8px] border hairline bg-[#232325] px-3.5 text-[13px] font-medium text-[#ededed] hover:bg-[#2a2a2d] disabled:opacity-40"
              >
                {t.saveSessionBtn}
              </button>
            </div>
          </form>
        </section>

        {/* Method 2: Pinterest API v5 OAuth Token */}
        <section className="flex flex-col rounded-[12px] border hairline bg-[#19191b] p-6">
          <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#ededed]">
            <KeyRound className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            {t.oauthTitle}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#a1a1a6]">
            {t.oauthBody}
          </p>

          <form onSubmit={handleTokenSubmit} className="mt-5 flex flex-col gap-3">
            <div>
              <label className="block text-[12px] text-[#a1a1a6]">
                {t.accessTokenLabel}
              </label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="pina_..."
                className="mt-1.5 h-9 w-full rounded-[8px] border hairline bg-[#141415] px-3 font-mono text-[13px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void openExternalUrl("https://developers.pinterest.com/apps/")}
                className="inline-flex items-center gap-1 text-[12px] text-[#a1a1a6] hover:text-[#ededed]"
              >
                Pinterest Developers
                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
              </button>
              <button
                type="submit"
                disabled={busy || !token.trim()}
                className="h-9 rounded-[8px] bg-[#ededed] px-4 text-[13px] font-medium text-[#141415] hover:bg-white disabled:opacity-40"
              >
                {busy ? t.verifyingBtn : t.verifyConnectBtn}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Connected Boards */}
      {boards.length > 0 && (
        <section className="rounded-[12px] border hairline bg-[#19191b] p-6">
          <div className="flex items-center gap-2 text-[15px] font-medium text-[#ededed]">
            <LayoutGrid className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            {t.yourBoardsTitle}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => (
              <div
                key={board.id}
                className="rounded-[10px] border hairline bg-[#141415] p-3.5"
              >
                <div className="truncate text-[14px] font-medium text-[#ededed]">
                  {board.name}
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[12px] text-[#85858b]">
                  <span className="tabular-nums">{board.pinCount} pins</span>
                  <span>{board.privacy.toLowerCase()}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
