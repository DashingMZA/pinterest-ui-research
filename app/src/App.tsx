// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\App.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { TitleBar } from "./components/TitleBar";
import { Sidebar } from "./components/Sidebar";
import { LiveResearchView } from "./components/LiveResearchView";
import { ExploreView } from "./components/ExploreView";
import { SelectedRefsView } from "./components/SelectedRefsView";
import { AccountView } from "./components/AccountView";
import { McpSetupView } from "./components/McpSetupView";
import { PinDetailDrawer } from "./components/PinDetailDrawer";
import {
  checkGithubUpdate,
  clearResearchHistory,
  connectPinterestToken,
  disconnectPinterest,
  downloadAndInstallUpdate,
  fetchPinterestBoards,
  focusAiClient,
  formatReferencesAsPrompt,
  getSharedState,
  openExternalUrl,
  openPinterestLoginWindow,
  removeReference,
  requestAiUiSpec,
  saveWebviewLogin,
  searchPinterest,
  simulateAiSearch,
  subscribeStateUpdates,
  syncPinterestProfile,
  toggleSelectReference,
  updateReferenceNote,
} from "./lib/bridge";
import { getInitialLang, STRINGS, type Lang } from "./lib/i18n";
import type {
  AiClientId,
  NavSection,
  PinItem,
  PinterestBoard,
  SelectedReference,
  SharedState,
  UiCategory,
  UpdateInfo,
} from "./types";

const INITIAL_STATE: SharedState = {
  version: 1,
  auth: { connected: false, mode: "none" },
  events: [],
  selectedReferences: [],
  cachedPins: {},
};

export function App() {
  const [lang, setLang] = useState<Lang>(() => getInitialLang());
  const [aiClient, setAiClient] = useState<AiClientId>(() => {
    try {
      const saved = localStorage.getItem("pinscope-ai-client") as AiClientId | null;
      if (saved) return saved;
    } catch {
      // ignore
    }
    return "antigravity";
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [section, setSection] = useState<NavSection>("live");
  const [state, setState] = useState<SharedState>(INITIAL_STATE);
  const [exploreBookmark, setExploreBookmark] = useState<string | null>(null);
  const [seenExploreIds, setSeenExploreIds] = useState<string[]>([]);
  const [lastExploreKey, setLastExploreKey] = useState<string>("");

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === "pt" ? "en" : "pt";
      try {
        localStorage.setItem("pinscope-lang", next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Block default browser right-click context menu outside text inputs
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      e.preventDefault();
    };
    window.addEventListener("contextmenu", handleContextMenu);
    return () => window.removeEventListener("contextmenu", handleContextMenu);
  }, []);
  const [bridgeOnline, setBridgeOnline] = useState(true);
  const [explorePins, setExplorePins] = useState<PinItem[]>([]);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreError, setExploreError] = useState<string | null>(null);
  const [lastSource, setLastSource] = useState<string | null>(null);
  const [boards, setBoards] = useState<PinterestBoard[]>([]);
  const [inspectedPin, setInspectedPin] = useState<PinItem | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);

  const handleCheckUpdate = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      const info = await checkGithubUpdate();
      if (info) setUpdateInfo(info);
    } catch {
      // Offline or GitHub rate limit
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  const handleInstallUpdate = useCallback(async () => {
    if (!updateInfo) return;
    if (updateInfo.installerUrl) {
      setInstallingUpdate(true);
      try {
        await downloadAndInstallUpdate(updateInfo.installerUrl);
      } finally {
        setInstallingUpdate(false);
      }
    } else if (updateInfo.releaseUrl) {
      await openExternalUrl(updateInfo.releaseUrl);
    }
  }, [updateInfo]);

  useEffect(() => {
    void handleCheckUpdate();
  }, [handleCheckUpdate]);

  const loadState = useCallback(async () => {
    try {
      const next = await getSharedState();
      setState(next);
      setBridgeOnline(true);
    } catch {
      setBridgeOnline(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
    let unlisten: (() => void) | undefined;
    void subscribeStateUpdates((next) => {
      setState(next);
      setBridgeOnline(true);
    }).then((fn) => {
      unlisten = fn;
    });

    const interval = setInterval(() => {
      void loadState();
    }, 5000);

    return () => {
      clearInterval(interval);
      if (unlisten) unlisten();
    };
  }, [loadState]);

  const selectedIds = useMemo(
    () => new Set(state.selectedReferences.map((r) => r.id)),
    [state.selectedReferences]
  );

  const selectedRefForDrawer = useMemo(
    () =>
      inspectedPin
        ? state.selectedReferences.find((r) => r.id === inspectedPin.id)
        : undefined,
    [inspectedPin, state.selectedReferences]
  );

  const handleSearch = async (query: string, category: UiCategory, limit = 20) => {
    setExploreLoading(true);
    setExploreError(null);
    const key = `${query.trim().toLowerCase()}::${category}`;
    const isRepeat = key === lastExploreKey && explorePins.length > 0;
    try {
      const res = await searchPinterest(
        query,
        category,
        limit,
        isRepeat ? exploreBookmark : null,
        isRepeat ? seenExploreIds : []
      );
      if (isRepeat) {
        // Keep previous pins on screen and prepend newly discovered unique pins
        setExplorePins((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          const fresh = res.pins.filter((p) => !existing.has(p.id));
          return [...fresh, ...prev];
        });
        setSeenExploreIds((prev) =>
          Array.from(new Set([...prev, ...res.pins.map((p) => p.id)]))
        );
      } else {
        // Keep previous pins if user is switching categories/queries? Append new unique batch on top!
        setExplorePins((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          const fresh = res.pins.filter((p) => !existing.has(p.id));
          return [...fresh, ...prev];
        });
        setSeenExploreIds((prev) =>
          Array.from(new Set([...prev, ...res.pins.map((p) => p.id)]))
        );
        setLastExploreKey(key);
      }
      setExploreBookmark(res.nextBookmark ?? null);
      setLastSource(res.source);
      await loadState();
    } catch (err) {
      setExploreError(err instanceof Error ? err.message : String(err));
    } finally {
      setExploreLoading(false);
    }
  };

  const handleLoadMore = async (query: string, category: UiCategory, limit = 20) => {
    setExploreLoading(true);
    setExploreError(null);
    try {
      const res = await searchPinterest(query, category, limit, exploreBookmark, seenExploreIds);
      if (res.pins.length > 0) {
        setExplorePins((prev) => {
          const existing = new Set(prev.map((p) => p.id));
          const fresh = res.pins.filter((p) => !existing.has(p.id));
          return [...fresh, ...prev];
        });
        setSeenExploreIds((prev) =>
          Array.from(new Set([...prev, ...res.pins.map((p) => p.id)]))
        );
      }
      setExploreBookmark(res.nextBookmark ?? null);
      setLastSource(res.source);
      await loadState();
    } catch (err) {
      setExploreError(err instanceof Error ? err.message : String(err));
    } finally {
      setExploreLoading(false);
    }
  };

  const handleClearExplore = () => {
    setExplorePins([]);
    setSeenExploreIds([]);
    setExploreBookmark(null);
    setLastExploreKey("");
  };

  const handleChangeAiClient = useCallback((client: AiClientId) => {
    setAiClient(client);
    try {
      localStorage.setItem("pinscope-ai-client", client);
    } catch {
      // ignore
    }
  }, []);

  const handleRequestAiSpec = useCallback(
    async (ref: SelectedReference) => {
      const next = await requestAiUiSpec(ref.id);
      setState(next);
      const prompt = `/pinterest-ui-research Analise visualmente a referência selecionada "${ref.title}" (pin_id: "${ref.id}", imagem: ${ref.imageUrl}) e salve a especificação JSON detalhada de volta no PinScope UI usando a ferramenta MCP pinterest_save_ui_spec.`;
      await navigator.clipboard.writeText(prompt);
      await focusAiClient(aiClient);
    },
    [aiClient]
  );

  const handleSendToAi = useCallback(
    async (refs: SelectedReference[]) => {
      const blocks = refs.map((ref) => {
        const specBlock = ref.uiSpec
          ? `\n\`\`\`json\n${JSON.stringify(ref.uiSpec, null, 2)}\n\`\`\``
          : "";
        return `${formatReferencesAsPrompt([ref])}${specBlock}`;
      });
      const prompt = `/pinterest-ui-research Use esta(s) referência(s) do PinScope UI (imagem + JSON spec) como base fiel para construir/atualizar a interface:\n\n${blocks.join("\n\n---\n\n")}`;
      await navigator.clipboard.writeText(prompt);
      await focusAiClient(aiClient);
    },
    [aiClient]
  );

  const handleClearHistory = async () => {
    const next = await clearResearchHistory();
    setState(next);
  };

  const handleToggleSelect = async (pin: PinItem) => {
    if (selectedIds.has(pin.id)) {
      const next = await removeReference(pin.id);
      setState(next);
    } else {
      const next = await toggleSelectReference(pin, "", pin.tags ?? []);
      setState(next);
    }
  };

  const handleSaveFromDrawer = async (
    pin: PinItem,
    note: string,
    tags: string[]
  ) => {
    if (selectedIds.has(pin.id)) {
      const next = await updateReferenceNote(pin.id, note, tags);
      setState(next);
    } else {
      const next = await toggleSelectReference(pin, note, tags);
      setState(next);
    }
    setInspectedPin(null);
  };

  const handleRemoveSelection = async (pinId: string) => {
    const next = await removeReference(pinId);
    setState(next);
    if (inspectedPin?.id === pinId) {
      setInspectedPin(null);
    }
  };

  const handleSimulateAi = async (query: string) => {
    const next = await simulateAiSearch(query);
    setState(next);
  };

  const handleConnectToken = async (token: string) => {
    const next = await connectPinterestToken(token);
    setState(next);
    const userBoards = await fetchPinterestBoards();
    setBoards(userBoards);
  };

  const handleRefreshBoards = async () => {
    const userBoards = await fetchPinterestBoards();
    setBoards(userBoards);
  };

  const handleSaveWebviewSession = async (username: string) => {
    const next = await saveWebviewLogin(username);
    setState(next);
  };

  const handleSyncProfile = async () => {
    const next = await syncPinterestProfile();
    setState(next);
  };

  const handleDisconnect = async () => {
    const next = await disconnectPinterest();
    setState(next);
    setBoards([]);
  };

  const t = STRINGS[lang];
  const sectionTitles: Record<NavSection, string> = {
    live: t.live,
    explore: t.explore,
    references: t.references,
    account: t.account,
    mcp: t.mcp,
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0e0e10] text-[#f4f4f5]">
      <TitleBar
        lang={lang}
        onToggleLang={toggleLang}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        bridgeOnline={bridgeOnline}
        activeTitle={sectionTitles[section]}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        installingUpdate={installingUpdate}
        onCheckUpdate={handleCheckUpdate}
        onInstallUpdate={handleInstallUpdate}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          lang={lang}
          collapsed={!sidebarOpen}
          active={section}
          onSelect={setSection}
          auth={state.auth}
          liveCount={state.events.filter((e) => e.actor === "ai").length}
          selectedCount={state.selectedReferences.length}
          bridgeOnline={bridgeOnline}
        />

        <main className="flex-1 overflow-y-auto">
          <div key={section} className="view-enter">
            {section === "live" && (
              <LiveResearchView
                lang={lang}
                state={state}
                bridgeOnline={bridgeOnline}
                onRefresh={loadState}
                onClearHistory={handleClearHistory}
                onSimulateAiSearch={handleSimulateAi}
                onToggleSelect={handleToggleSelect}
                onInspectPin={setInspectedPin}
                onOpenMcpSetup={() => setSection("mcp")}
              />
            )}

            {section === "explore" && (
              <ExploreView
                lang={lang}
                pins={explorePins}
                loading={exploreLoading}
                error={exploreError}
                lastSource={lastSource}
                hasMore={Boolean(exploreBookmark)}
                selectedIds={selectedIds}
                onSearch={handleSearch}
                onLoadMore={handleLoadMore}
                onClearPins={handleClearExplore}
                onToggleSelect={handleToggleSelect}
                onInspectPin={setInspectedPin}
              />
            )}

            {section === "references" && (
              <SelectedRefsView
                lang={lang}
                aiClient={aiClient}
                pendingSpecRequests={state.pendingSpecRequests ?? []}
                references={state.selectedReferences}
                onInspect={setInspectedPin}
                onRemove={handleRemoveSelection}
                onRequestAiSpec={handleRequestAiSpec}
                onSendToAi={handleSendToAi}
                onGoExplore={() => setSection("explore")}
              />
            )}

            {section === "account" && (
              <AccountView
                lang={lang}
                auth={state.auth}
                boards={boards}
                onOpenWebviewLogin={openPinterestLoginWindow}
                onSyncProfile={handleSyncProfile}
                onSaveWebviewSession={handleSaveWebviewSession}
                onConnectToken={handleConnectToken}
                onRefreshBoards={handleRefreshBoards}
                onDisconnect={handleDisconnect}
              />
            )}

            {section === "mcp" && (
              <McpSetupView
                lang={lang}
                bridgeOnline={bridgeOnline}
                aiClient={aiClient}
                onChangeAiClient={handleChangeAiClient}
              />
            )}
          </div>
        </main>
      </div>

      <PinDetailDrawer
        lang={lang}
        pin={inspectedPin}
        selectedRef={selectedRefForDrawer}
        onClose={() => setInspectedPin(null)}
        onSaveSelection={handleSaveFromDrawer}
        onRemoveSelection={handleRemoveSelection}
      />
    </div>
  );
}

export default App;
