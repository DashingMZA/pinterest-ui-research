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
import type { PinterestAuthState, PinterestBoard } from "../types";

interface AccountViewProps {
  auth: PinterestAuthState;
  boards: PinterestBoard[];
  onOpenWebviewLogin: () => Promise<void>;
  onSaveWebviewSession: (username: string) => Promise<void>;
  onConnectToken: (token: string) => Promise<void>;
  onRefreshBoards: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function AccountView({
  auth,
  boards,
  onOpenWebviewLogin,
  onSaveWebviewSession,
  onConnectToken,
  onRefreshBoards,
  onDisconnect,
}: AccountViewProps) {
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
      setStatusMsg("Pinterest API v5 account verified and synced with MCP.");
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
      setStatusMsg("Pinterest webview session recorded for this desktop panel.");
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
            Pinterest account
          </h1>
          <p className="mt-1 text-[14px] text-[#a1a1a6]">
            Sign in with Pinterest inside the desktop webview or connect an API v5 OAuth token
          </p>
        </div>

        {auth.connected && (
          <button
            type="button"
            onClick={onDisconnect}
            className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#19191b] px-4 text-[13px] font-medium text-[#e5484d] transition-colors duration-150 hover:bg-[#232325]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            Disconnect
          </button>
        )}
      </div>

      {/* Current status banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border hairline bg-[#19191b] p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#232325] text-[14px] font-medium text-[#ededed]">
            {auth.username ? auth.username.slice(0, 2).toUpperCase() : "PT"}
          </div>
          <div>
            <div className="flex items-center gap-2 text-[15px] font-medium text-[#ededed]">
              {auth.connected ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#4cc38a]" strokeWidth={1.5} />
                  <span>{auth.accountName || `@${auth.username}`}</span>
                </>
              ) : (
                <span>Not signed in to Pinterest</span>
              )}
            </div>
            <div className="mt-0.5 text-[13px] text-[#85858b]">
              {auth.connected
                ? auth.mode === "oauth_token"
                  ? "Authenticated via Pinterest API v5 OAuth token (shared with MCP server)"
                  : "Signed in via desktop Pinterest webview"
                : "Sign in below to access your boards and authenticated search limits"}
            </div>
          </div>
        </div>
        {auth.connected && auth.mode === "oauth_token" && (
          <button
            type="button"
            onClick={onRefreshBoards}
            className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#232325] px-3.5 text-[13px] text-[#ededed] transition-colors duration-150 hover:bg-[#2a2a2d]"
          >
            <RefreshCw className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            Refresh boards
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
        {/* Method 1: Native Tauri Webview Login */}
        <section className="flex flex-col rounded-[12px] border hairline bg-[#19191b] p-6">
          <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#ededed]">
            <LogIn className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            Interactive Pinterest login
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#a1a1a6]">
            Opens Pinterest directly in a native Tauri v2 window so you can sign in with your
            account (Google, email, or 2FA) without leaving the app.
          </p>

          <div className="mt-5">
            <button
              type="button"
              onClick={onOpenWebviewLogin}
              className="flex h-9 items-center gap-2 rounded-[8px] bg-[#d92d3a] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#c42330]"
            >
              <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
              Open Pinterest login window
            </button>
          </div>

          <form onSubmit={handleWebviewConfirm} className="mt-6 border-t hairline pt-5">
            <label className="block text-[12px] text-[#a1a1a6]">
              Confirm your Pinterest handle after signing in
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={webviewUsername}
                onChange={(e) => setWebviewUsername(e.target.value)}
                placeholder="username"
                className="h-9 flex-1 rounded-[8px] border hairline bg-[#141415] px-3 text-[13px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !webviewUsername.trim()}
                className="h-9 rounded-[8px] border hairline bg-[#232325] px-3.5 text-[13px] font-medium text-[#ededed] transition-colors duration-150 hover:bg-[#2a2a2d] disabled:opacity-40"
              >
                Save session
              </button>
            </div>
          </form>
        </section>

        {/* Method 2: Pinterest API v5 OAuth Token */}
        <section className="flex flex-col rounded-[12px] border hairline bg-[#19191b] p-6">
          <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#ededed]">
            <KeyRound className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
            Pinterest API v5 OAuth token
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#a1a1a6]">
            Connect an official Pinterest Developer OAuth access token (scopes: boards:read,
            pins:read, user_accounts:read) for full board listing and API search in both the panel
            and MCP server.
          </p>

          <form onSubmit={handleTokenSubmit} className="mt-5 flex flex-col gap-3">
            <div>
              <label className="block text-[12px] text-[#a1a1a6]">Access token</label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="pina_..."
                className="mt-1.5 h-9 w-full rounded-[8px] border hairline bg-[#141415] px-3 font-mono text-[13px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <a
                href="https://developers.pinterest.com/apps/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] text-[#a1a1a6] hover:text-[#ededed]"
              >
                Pinterest Developers
                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
              </a>
              <button
                type="submit"
                disabled={busy || !token.trim()}
                className="h-9 rounded-[8px] bg-[#ededed] px-4 text-[13px] font-medium text-[#141415] transition-colors duration-150 hover:bg-white disabled:opacity-40"
              >
                {busy ? "Verifying" : "Verify and connect"}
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
            Your Pinterest boards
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
