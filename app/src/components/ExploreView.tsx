// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\ExploreView.tsx
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  ExternalLink,
  Search,
  Shuffle,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { openExternalUrl } from "../lib/bridge";
import { STRINGS, type Lang } from "../lib/i18n";
import type { PinItem, UiCategory } from "../types";

interface ExploreViewProps {
  lang: Lang;
  pins: PinItem[];
  loading: boolean;
  error: string | null;
  lastSource: string | null;
  hasMore: boolean;
  selectedIds: Set<string>;
  onSearch: (query: string, category: UiCategory, limit: number) => Promise<void>;
  onLoadMore: (query: string, category: UiCategory, limit: number) => Promise<void>;
  onClearPins: () => void;
  onToggleSelect: (pin: PinItem) => Promise<void>;
  onInspectPin: (pin: PinItem) => void;
}

const CATEGORIES: Array<{ id: UiCategory; label: string }> = [
  { id: "all", label: "All UI" },
  { id: "dashboard", label: "Dashboards" },
  { id: "mobile", label: "Mobile" },
  { id: "design system", label: "Design systems" },
  { id: "landing", label: "Landing pages" },
  { id: "typography", label: "Typography" },
  { id: "dark ui", label: "Dark UI" },
];

const QUICK_PROMPTS = [
  "linear dark sidebar dashboard",
  "fintech mobile app cards",
  "minimal editorial web typography",
  "saas pricing table light mode",
  "data visualization analytics ui",
];

export function ExploreView({
  lang,
  pins,
  loading,
  error,
  lastSource,
  hasMore,
  selectedIds,
  onSearch,
  onLoadMore,
  onClearPins,
  onToggleSelect,
  onInspectPin,
}: ExploreViewProps) {
  const t = STRINGS[lang];
  const categoryLabels: Record<UiCategory, string> = {
    all: t.catAll,
    dashboard: t.catDashboard,
    mobile: t.catMobile,
    "design system": t.catDesignSystem,
    landing: t.catLanding,
    typography: t.catTypography,
    "dark ui": t.catDarkUi,
  };
  const [query, setQuery] = useState("minimal dark dashboard ui");
  const [category, setCategory] = useState<UiCategory>("all");
  const [limit, setLimit] = useState<number>(20);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    await onSearch(query.trim(), category, limit);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-6 px-8 py-6">
      {/* Header + Search */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-tight text-[#ededed]">
              {t.exploreTitle}
            </h1>
            <p className="mt-1 text-[14px] text-[#a1a1a6]">
              {t.exploreSubtitle}
            </p>
          </div>
          {lastSource && (
            <span className="font-mono text-[12px] text-[#85858b]">
              Source: {lastSource}
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[280px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#85858b]"
              strokeWidth={1.5}
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-10 w-full rounded-[8px] border hairline bg-[#19191b] pr-14 pl-10 text-[14px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-[4px] border hairline bg-[#232325] px-1.5 py-0.5 font-mono text-[11px] text-[#85858b]">
              Ctrl K
            </kbd>
          </div>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            title={lang === "pt" ? "Quantidade de UIs por busca" : "Number of UI pins per search"}
            className="h-10 rounded-[8px] border hairline bg-[#141416] px-2.5 font-mono text-[12px] text-[#f4f4f5] focus:border-[#ededed]/30 focus:outline-none"
          >
            <option value={12}>12 UIs</option>
            <option value={20}>20 UIs</option>
            <option value={30}>30 UIs</option>
            <option value={50}>50 UIs</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="flex h-10 items-center gap-2 rounded-[8px] bg-[#d92d3a] px-5 text-[14px] font-medium text-white btn-primary-highlight hover:bg-[#c42330] disabled:opacity-50"
          >
            {loading ? t.searchingBtn : t.searchBtn}
          </button>
          {pins.length > 0 && (
            <>
              <button
                type="button"
                disabled={loading || !query.trim()}
                onClick={() => void onLoadMore(query.trim(), category, limit)}
                title={
                  lang === "pt"
                    ? "Buscar outras referências diferentes mantendo as atuais"
                    : "Fetch a fresh batch of different UI pins"
                }
                className="flex h-10 items-center gap-2 rounded-[8px] border hairline bg-[#141416] px-4 text-[13px] font-medium text-[#f4f4f5] hover:bg-[#1c1c1f] disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#a1a1aa]" strokeWidth={1.5} />
                {lang === "pt" ? "Buscar outras" : "Find different"}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onClearPins}
                title={lang === "pt" ? "Limpar cards da tela" : "Clear loaded cards"}
                className="flex h-10 items-center gap-1.5 rounded-[8px] border hairline bg-[#141416] px-3 text-[13px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#ef4444] disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                {lang === "pt" ? "Limpar" : "Clear"}
              </button>
            </>
          )}
        </form>

        {/* Categories */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  if (query.trim()) {
                    void onSearch(query.trim(), cat.id, limit);
                  }
                }}
                className={`h-8 rounded-[6px] px-3 text-[13px] ${
                  category === cat.id
                    ? "bg-[#232325] text-[#ededed] active-row-highlight"
                    : "text-[#a1a1a6] hover:bg-[#19191b] hover:text-[#ededed]"
                }`}
              >
                {categoryLabels[cat.id]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[12px] text-[#85858b]">
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="tabular-nums">
              {pins.length} {t.pinsLoaded}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-[13px] text-[#ededed]">
          {error}
        </div>
      )}

      {/* Contact sheet masonry grid — with obsidian loading skeletons & staggered card entrance */}
      {loading ? (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {[220, 300, 250, 280, 260, 210, 310, 240].map((h, i) => (
            <div
              key={i}
              style={{ animationDelay: `${i * 40}ms` }}
              className="card-enter mb-4 break-inside-avoid overflow-hidden rounded-[12px] border hairline bg-[#141416]"
            >
              <div
                style={{ height: `${h}px` }}
                className="skeleton-obsidian w-full"
              />
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <div className="flex-1 space-y-2">
                  <div className="skeleton-obsidian h-3.5 w-3/4 rounded-[4px]" />
                  <div className="skeleton-obsidian h-2.5 w-1/2 rounded-[4px]" />
                </div>
                <div className="skeleton-obsidian h-6 w-6 rounded-[6px]" />
              </div>
            </div>
          ))}
        </div>
      ) : pins.length === 0 ? (
        <div className="rounded-[12px] border hairline bg-[#19191b] p-8">
          <div className="text-[15px] font-medium text-[#ededed]">
            Start a Pinterest UI search
          </div>
          <p className="mt-1 text-[14px] text-[#a1a1a6]">
            Pick a quick UI reference query below or type your own above
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  void onSearch(sample, category, limit);
                }}
                className="rounded-[8px] border hairline bg-[#141415] px-3 py-1.5 text-[13px] text-[#a1a1a6] transition-colors duration-150 hover:bg-[#232325] hover:text-[#ededed]"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {pins.map((pin, idx) => {
            const isSelected = selectedIds.has(pin.id);
            return (
              <figure
                key={pin.id}
                style={{ animationDelay: `${Math.min(idx, 6) * 40}ms` }}
                className={`card-enter group mb-4 break-inside-avoid overflow-hidden rounded-[12px] border bg-[#141416] ${
                  isSelected ? "border-[#d92d3a]" : "hairline hover:border-[#ededed]/20"
                }`}
              >
                <div className="relative bg-[#0f0f10]">
                  <button
                    type="button"
                    onClick={() => onInspectPin(pin)}
                    className="block w-full text-left"
                  >
                    <img
                      src={pin.imageUrl}
                      alt={pin.title}
                      loading="lazy"
                      className="block w-full object-cover"
                    />
                  </button>

                  {/* Top right select button */}
                  <button
                    type="button"
                    onClick={() => onToggleSelect(pin)}
                    className={`absolute top-2.5 right-2.5 flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-medium transition-colors duration-150 ${
                      isSelected
                        ? "bg-[#d92d3a] text-white"
                        : "bg-[#141415]/90 text-[#ededed] opacity-0 backdrop-blur-sm group-hover:opacity-100 hover:bg-[#232325]"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Selected
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Select
                      </>
                    )}
                  </button>
                </div>

                <figcaption className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-[#ededed]">
                      {pin.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#85858b]">
                      {pin.dominantColor && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border hairline"
                          style={{ backgroundColor: pin.dominantColor }}
                        />
                      )}
                      <span className="truncate">{pin.author}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void openExternalUrl(pin.sourceUrl)}
                    title={t.openPin}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#85858b] hover:bg-[#232325] hover:text-[#ededed]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}

      {pins.length > 0 && hasMore && (
        <div className="flex justify-center pt-2 pb-4">
          <button
            type="button"
            disabled={loading}
            onClick={() => void onLoadMore(query.trim(), category, limit)}
            className="flex h-10 items-center gap-2 rounded-[10px] border hairline bg-[#141416] px-5 text-[13px] font-medium text-[#f4f4f5] hover:bg-[#1c1c1f] disabled:opacity-50"
          >
            <Shuffle className="h-4 w-4 text-[#a1a1aa]" strokeWidth={1.5} />
            {loading
              ? t.searchingBtn
              : lang === "pt"
                ? "Buscar outras referências de UI"
                : "Load more different UI pins"}
          </button>
        </div>
      )}
    </div>
  );
}
