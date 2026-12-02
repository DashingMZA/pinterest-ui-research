// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\LiveResearchView.tsx
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Eye,
  Play,
  RefreshCw,
  Search,
  Terminal,
} from "lucide-react";
import { STRINGS, type Lang } from "../lib/i18n";
import type { PinItem, ResearchEvent, SharedState } from "../types";

interface LiveResearchViewProps {
  lang: Lang;
  state: SharedState;
  bridgeOnline: boolean;
  onRefresh: () => Promise<void>;
  onSimulateAiSearch: (query: string) => Promise<void>;
  onToggleSelect: (pin: PinItem) => Promise<void>;
  onInspectPin: (pin: PinItem) => void;
  onOpenMcpSetup: () => void;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

export function LiveResearchView({
  lang,
  state,
  bridgeOnline,
  onRefresh,
  onSimulateAiSearch,
  onToggleSelect,
  onInspectPin,
  onOpenMcpSetup,
}: LiveResearchViewProps) {
  const t = STRINGS[lang];
  const [simulating, setSimulating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterActor, setFilterActor] = useState<"all" | "ai" | "user">("all");

  const selectedIds = new Set(state.selectedReferences.map((r) => r.id));
  const aiEvents = state.events.filter((e) => e.actor === "ai");
  const visibleEvents = state.events.filter((e) =>
    filterActor === "all" ? true : e.actor === filterActor
  );

  // Build 12-point monochrome activity sparkline from real events
  const chartPoints = useMemo(() => {
    const buckets = new Array<number>(12).fill(0);
    const total = state.events.length;
    state.events.forEach((ev, idx) => {
      const slot = Math.min(11, Math.floor(((total - 1 - idx) / Math.max(total, 1)) * 12));
      buckets[slot] += ev.resultCount ? Math.min(ev.resultCount, 12) : 2;
    });
    const maxVal = Math.max(...buckets, 10);
    const width = 760;
    const height = 148;
    const pts = buckets.map((val, i) => {
      const x = Math.round((i / 11) * width);
      const y = Math.round(height - 16 - (val / maxVal) * (height - 34));
      return { x, y, val };
    });
    const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
    const activeIdx = pts.reduce((best, p, i) => (p.val >= pts[best].val ? i : best), 0);
    return { pts, linePath, areaPath, width, height, activeIdx };
  }, [state.events]);

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      const queries = [
        "minimal dark analytics dashboard ui",
        "linear style sidebar desktop app ui",
        "editorial fintech mobile card design",
        "clean saas settings page typography",
      ];
      const next = queries[state.events.length % queries.length];
      await onSimulateAiSearch(next);
    } finally {
      setSimulating(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-7 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-medium leading-[1.2] tracking-tight text-[#f4f4f5]">
            {t.liveTitle}
          </h1>
          <p className="mt-1 text-[13.5px] text-[#6e6e77]">{t.liveSubtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex h-9 items-center gap-2 rounded-[10px] border hairline bg-[#141416] px-3.5 text-[13px] font-medium text-[#f4f4f5] hover:bg-[#1c1c1f]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#a1a1aa] ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            {t.syncState}
          </button>
          <button
            type="button"
            disabled={simulating}
            onClick={handleSimulate}
            className="flex h-9 items-center gap-2 rounded-[10px] bg-[#f4f4f5] px-4 text-[13px] font-medium text-[#0a0a0b] hover:bg-white disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            {simulating ? t.runningTest : t.testAiSearch}
          </button>
        </div>
      </div>

      {/* Top 3 Stat Cards — Slavik Bushko obsidian card geometry */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[14px] border hairline bg-[#141416] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#a1a1aa]">
            <span>{t.statAiQueries}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#4ade80]/10 px-2 py-0.5 font-mono text-[11px] text-[#4ade80]">
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
              MCP
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="font-mono text-[28px] font-medium leading-none tabular-nums text-[#f4f4f5]">
              {aiEvents.length}
            </span>
            <span className="text-[12px] text-[#4ade80]">
              +{state.events.length}
            </span>
            <span className="text-[12px] text-[#6e6e77]">{t.statTotalEvents}</span>
          </div>
        </div>

        <div className="rounded-[14px] border hairline bg-[#141416] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#a1a1aa]">
            <span>{t.statSelectedRefs}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#4ade80]/10 px-2 py-0.5 font-mono text-[11px] text-[#4ade80]">
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
              736px
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="font-mono text-[28px] font-medium leading-none tabular-nums text-[#f4f4f5]">
              {state.selectedReferences.length}
            </span>
            <span className="truncate text-[12px] text-[#6e6e77]">
              {t.statMcpExposed}
            </span>
          </div>
        </div>

        <div className="rounded-[14px] border hairline bg-[#141416] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#a1a1aa]">
            <span>{t.statLocalBridge}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[11px] ${
                bridgeOnline
                  ? "bg-[#4ade80]/10 text-[#4ade80]"
                  : "bg-[#ef4444]/10 text-[#ef4444]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  bridgeOnline ? "bg-[#4ade80]" : "bg-[#ef4444]"
                }`}
              />
              {bridgeOnline ? "Live" : "Off"}
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-mono text-[22px] font-medium leading-none tabular-nums text-[#f4f4f5]">
              :47821
            </span>
            <span className="truncate text-[12px] text-[#6e6e77]">
              {bridgeOnline ? t.statBridgeOnline : t.statBridgeOffline}
            </span>
          </div>
        </div>
      </div>

      {/* Monochrome Activity Overview Chart (Slavik reference centerpiece) */}
      <section className="rounded-[14px] border hairline bg-[#141416] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[13px] text-[#a1a1aa]">
              {lang === "pt" ? "Volume de pesquisa ao longo da sessão" : "Research activity over session"}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="font-mono text-[26px] font-medium leading-none tabular-nums text-[#f4f4f5]">
                {Object.keys(state.cachedPins).length}
              </span>
              <span className="text-[12px] text-[#6e6e77]">
                {lang === "pt" ? "pins indexados no cache local" : "pins indexed in local cache"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMcpSetup}
            className="flex h-8 items-center gap-1.5 rounded-[8px] border hairline bg-[#1c1c1f] px-3 text-[12px] text-[#a1a1aa] hover:text-[#f4f4f5]"
          >
            <Terminal className="h-3.5 w-3.5 text-[#6e6e77]" strokeWidth={1.5} />
            {t.mcpConfig}
          </button>
        </div>

        <div className="mt-4 w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${chartPoints.width} ${chartPoints.height}`}
            className="h-[140px] w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="pinscopeAreaFade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f4f4f5" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#f4f4f5" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Subtle horizontal gridlines */}
            {[32, 72, 112].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2={chartPoints.width}
                y2={y}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="1"
              />
            ))}
            <path d={chartPoints.areaPath} fill="url(#pinscopeAreaFade)" />
            <path
              d={chartPoints.linePath}
              fill="none"
              stroke="rgba(244,244,245,0.75)"
              strokeWidth="1.5"
            />
            {chartPoints.pts[chartPoints.activeIdx] && (
              <>
                <line
                  x1={chartPoints.pts[chartPoints.activeIdx].x}
                  y1="10"
                  x2={chartPoints.pts[chartPoints.activeIdx].x}
                  y2={chartPoints.height}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1"
                />
                <circle
                  cx={chartPoints.pts[chartPoints.activeIdx].x}
                  cy={chartPoints.pts[chartPoints.activeIdx].y}
                  r="4"
                  fill="#f4f4f5"
                />
              </>
            )}
          </svg>
        </div>
      </section>

      {/* Bottom 2-column grid: Activity Stream + Quick References */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left 2 cols: Live Stream with Slavik underline tabs */}
        <section className="flex flex-col rounded-[14px] border hairline bg-[#141416] p-5 xl:col-span-2">
          <div className="flex items-center justify-between border-b hairline pb-3">
            <div className="flex items-center gap-5">
              {(["all", "ai", "user"] as const).map((tab) => {
                const isActive = filterActor === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterActor(tab)}
                    className={`relative pb-3 -mb-3.5 text-[13px] font-medium ${
                      isActive
                        ? "text-[#f4f4f5]"
                        : "text-[#6e6e77] hover:text-[#a1a1aa]"
                    }`}
                  >
                    {tab === "all"
                      ? t.filterAll
                      : tab === "ai"
                        ? t.filterAi
                        : t.filterManual}
                    {isActive && (
                      <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#f4f4f5]" />
                    )}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#6e6e77]">
              {visibleEvents.length}
            </span>
          </div>

          {visibleEvents.length === 0 ? (
            <div className="flex flex-col items-start py-8">
              <div className="text-[14px] font-medium text-[#f4f4f5]">
                {t.waitingTitle}
              </div>
              <p className="mt-1.5 max-w-[480px] text-[13px] leading-relaxed text-[#6e6e77]">
                {t.waitingBody}
              </p>
              <button
                type="button"
                onClick={handleSimulate}
                className="mt-4 flex h-9 items-center gap-2 rounded-[10px] bg-[#d92d3a] px-4 text-[13px] font-medium text-white btn-primary-highlight hover:bg-[#c42330]"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
                {t.runLiveTest}
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              {visibleEvents.slice(0, 10).map((event: ResearchEvent) => (
                <article
                  key={event.id}
                  className="rounded-[12px] border hairline bg-[#0e0e10] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          event.actor === "ai" ? "bg-[#d92d3a]" : "bg-[#6e6e77]"
                        }`}
                      />
                      <span className="font-mono text-[11px] text-[#6e6e77]">
                        {event.actor === "ai" ? t.actorAi : t.actorYou}
                      </span>
                      <span className="text-[#6e6e77]">/</span>
                      <span className="text-[13px] font-medium text-[#f4f4f5]">
                        {event.summary}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#6e6e77]">
                      {formatTime(event.timestamp)}
                    </span>
                  </div>

                  {event.resultsPreview && event.resultsPreview.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                      {event.resultsPreview.map((pin) => {
                        const isSelected = selectedIds.has(pin.id);
                        return (
                          <div
                            key={pin.id}
                            className="group overflow-hidden rounded-[8px] border hairline bg-[#141416]"
                          >
                            <button
                              type="button"
                              onClick={() => onInspectPin(pin)}
                              className="block aspect-[4/3] w-full overflow-hidden bg-[#0a0a0b] text-left"
                            >
                              <img
                                src={pin.imageUrl}
                                alt={pin.title}
                                loading="lazy"
                                className="h-full w-full object-cover group-hover:opacity-90"
                              />
                            </button>
                            <div className="flex items-center justify-between gap-1.5 px-2 py-1.5">
                              <span className="truncate text-[11px] text-[#a1a1aa]">
                                {pin.title}
                              </span>
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => onInspectPin(pin)}
                                  className="flex h-5 w-5 items-center justify-center rounded-[4px] text-[#6e6e77] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
                                >
                                  <Eye className="h-3 w-3" strokeWidth={1.5} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleSelect(pin)}
                                  className={`flex h-5 w-5 items-center justify-center rounded-[4px] ${
                                    isSelected
                                      ? "bg-[#d92d3a] text-white"
                                      : "text-[#6e6e77] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
                                  }`}
                                >
                                  {isSelected ? (
                                    <Check className="h-3 w-3" strokeWidth={1.75} />
                                  ) : (
                                    <Bookmark className="h-3 w-3" strokeWidth={1.5} />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right 1 col: Selected References quick dock */}
        <section className="flex flex-col rounded-[14px] border hairline bg-[#141416] p-5">
          <div className="flex items-center justify-between">
            <div className="text-[14px] font-medium text-[#f4f4f5]">
              {t.references}
            </div>
            <span className="font-mono text-[12px] tabular-nums text-[#6e6e77]">
              {state.selectedReferences.length}
            </span>
          </div>

          {state.selectedReferences.length === 0 ? (
            <p className="mt-4 text-[13px] leading-relaxed text-[#6e6e77]">
              {t.noRefsBody}
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-2.5">
              {state.selectedReferences.slice(0, 6).map((ref) => (
                <button
                  key={ref.id}
                  type="button"
                  onClick={() => onInspectPin(ref)}
                  className="flex items-center gap-3 rounded-[10px] border hairline bg-[#0e0e10] p-2 text-left hover:border-white/15 hover:bg-[#1c1c1f]"
                >
                  <img
                    src={ref.imageUrl}
                    alt={ref.title}
                    className="h-11 w-14 shrink-0 rounded-[6px] bg-[#0a0a0b] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-[#f4f4f5]">
                      {ref.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[#6e6e77]">
                      {ref.dominantColor && (
                        <span
                          className="h-2 w-2 rounded-full border hairline"
                          style={{ backgroundColor: ref.dominantColor }}
                        />
                      )}
                      <span className="truncate">{ref.author}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
