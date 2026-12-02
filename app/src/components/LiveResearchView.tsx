// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\LiveResearchView.tsx
import { useState } from "react";
import {
  Bookmark,
  Check,
  Eye,
  Play,
  RefreshCw,
  Search,
  Terminal,
} from "lucide-react";
import type { PinItem, ResearchEvent, SharedState } from "../types";

interface LiveResearchViewProps {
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
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "";
  }
}

export function LiveResearchView({
  state,
  bridgeOnline,
  onRefresh,
  onSimulateAiSearch,
  onToggleSelect,
  onInspectPin,
  onOpenMcpSetup,
}: LiveResearchViewProps) {
  const [simulating, setSimulating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterActor, setFilterActor] = useState<"all" | "ai" | "user">("all");

  const selectedIds = new Set(state.selectedReferences.map((r) => r.id));
  const aiEvents = state.events.filter((e) => e.actor === "ai");
  const visibleEvents = state.events.filter((e) =>
    filterActor === "all" ? true : e.actor === filterActor
  );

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
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-8 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-tight text-[#ededed]">
            Live AI research
          </h1>
          <p className="mt-1 text-[14px] text-[#a1a1a6]">
            Monitor every Pinterest query, pin inspection, and reference saved by connected AI agents
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#19191b] px-3.5 text-[13px] font-medium text-[#ededed] transition-colors duration-150 hover:bg-[#232325]"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#a1a1a6] ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            Sync state
          </button>
          <button
            type="button"
            disabled={simulating}
            onClick={handleSimulate}
            className="flex h-9 items-center gap-2 rounded-[8px] bg-[#ededed] px-4 text-[13px] font-medium text-[#141415] transition-colors duration-150 hover:bg-white disabled:opacity-50"
          >
            <Play className="h-4 w-4" strokeWidth={1.5} />
            {simulating ? "Running test query" : "Test AI search"}
          </button>
        </div>
      </div>

      {/* Stat row — numbers only, unslop craft */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[12px] border hairline bg-[#19191b] p-5">
          <div className="text-[13px] text-[#a1a1a6]">AI queries logged</div>
          <div className="mt-2 font-mono text-[30px] font-medium leading-none tabular-nums text-[#ededed]">
            {aiEvents.length}
          </div>
          <div className="mt-2 text-[12px] text-[#85858b]">
            {state.events.length} total events in local history
          </div>
        </div>

        <div className="rounded-[12px] border hairline bg-[#19191b] p-5">
          <div className="text-[13px] text-[#a1a1a6]">Selected UI references</div>
          <div className="mt-2 font-mono text-[30px] font-medium leading-none tabular-nums text-[#ededed]">
            {state.selectedReferences.length}
          </div>
          <div className="mt-2 text-[12px] text-[#85858b]">
            Exposed to MCP via get_selected_references
          </div>
        </div>

        <div className="rounded-[12px] border hairline bg-[#19191b] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#a1a1a6]">
            <span>Local MCP bridge</span>
            <span
              className={`h-2 w-2 rounded-full ${
                bridgeOnline ? "bg-[#4cc38a]" : "bg-[#e5484d]"
              }`}
            />
          </div>
          <div className="mt-2 font-mono text-[22px] font-medium leading-[30px] tabular-nums text-[#ededed]">
            127.0.0.1:47821
          </div>
          <div className="mt-2 text-[12px] text-[#85858b]">
            {bridgeOnline ? "Listening for stdio MCP tool calls" : "Bridge offline"}
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center justify-between border-b hairline pb-3">
        <div className="flex items-center gap-1">
          {(["all", "ai", "user"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterActor(tab)}
              className={`h-8 rounded-[6px] px-3 text-[13px] transition-colors duration-150 ${
                filterActor === tab
                  ? "bg-[#232325] text-[#ededed] active-row-highlight"
                  : "text-[#85858b] hover:text-[#ededed]"
              }`}
            >
              {tab === "all" ? "All activity" : tab === "ai" ? "AI agent" : "Manual"}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenMcpSetup}
          className="flex items-center gap-1.5 text-[13px] text-[#a1a1a6] transition-colors duration-150 hover:text-[#ededed]"
        >
          <Terminal className="h-4 w-4 text-[#85858b]" strokeWidth={1.5} />
          MCP config
        </button>
      </div>

      {/* Event stream */}
      {visibleEvents.length === 0 ? (
        <div className="flex flex-col items-start justify-center rounded-[12px] border hairline bg-[#19191b] p-8">
          <div className="text-[15px] font-medium text-[#ededed]">
            Waiting for AI research activity
          </div>
          <p className="mt-1.5 max-w-[540px] text-[14px] leading-relaxed text-[#a1a1a6]">
            Connect your AI agent to the pinterest-ui-research MCP server and ask it to research UI
            patterns on Pinterest. Every query and inspected pin will stream here in real time.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleSimulate}
              className="flex h-9 items-center gap-2 rounded-[8px] bg-[#d92d3a] px-4 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#c42330]"
            >
              <Search className="h-4 w-4" strokeWidth={1.5} />
              Run live Pinterest test query
            </button>
            <button
              type="button"
              onClick={onOpenMcpSetup}
              className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#232325] px-4 text-[13px] font-medium text-[#ededed] transition-colors duration-150 hover:bg-[#2a2a2d]"
            >
              View MCP setup
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleEvents.map((event: ResearchEvent) => (
            <article
              key={event.id}
              className="rounded-[12px] border hairline bg-[#19191b] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      event.actor === "ai" ? "bg-[#d92d3a]" : "bg-[#85858b]"
                    }`}
                  />
                  <span className="font-mono text-[12px] text-[#a1a1a6]">
                    {event.actor === "ai" ? "AI agent" : "You"}
                  </span>
                  <span className="text-[#85858b]">/</span>
                  <span className="text-[14px] font-medium text-[#ededed]">
                    {event.summary}
                  </span>
                </div>
                <span className="font-mono text-[12px] tabular-nums text-[#85858b]">
                  {formatTime(event.timestamp)}
                </span>
              </div>

              {event.resultsPreview && event.resultsPreview.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {event.resultsPreview.map((pin) => {
                    const isSelected = selectedIds.has(pin.id);
                    return (
                      <div
                        key={pin.id}
                        className="group relative overflow-hidden rounded-[8px] border hairline bg-[#141415]"
                      >
                        <button
                          type="button"
                          onClick={() => onInspectPin(pin)}
                          className="block aspect-[4/3] w-full overflow-hidden bg-[#0f0f10] text-left"
                        >
                          <img
                            src={pin.imageUrl}
                            alt={pin.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-opacity duration-150 group-hover:opacity-90"
                          />
                        </button>
                        <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                          <span className="truncate text-[12px] text-[#a1a1a6]">
                            {pin.title}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              title="Inspect pin"
                              onClick={() => onInspectPin(pin)}
                              className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[#85858b] transition-colors duration-150 hover:bg-[#232325] hover:text-[#ededed]"
                            >
                              <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              title={isSelected ? "Selected reference" : "Select reference"}
                              onClick={() => onToggleSelect(pin)}
                              className={`flex h-6 w-6 items-center justify-center rounded-[5px] transition-colors duration-150 ${
                                isSelected
                                  ? "bg-[#d92d3a] text-white"
                                  : "text-[#85858b] hover:bg-[#232325] hover:text-[#ededed]"
                              }`}
                            >
                              {isSelected ? (
                                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                              ) : (
                                <Bookmark className="h-3.5 w-3.5" strokeWidth={1.5} />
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
    </div>
  );
}
