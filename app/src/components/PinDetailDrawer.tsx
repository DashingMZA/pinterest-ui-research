// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\PinDetailDrawer.tsx
import { useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  ExternalLink,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { openExternalUrl } from "../lib/bridge";
import { STRINGS, type Lang } from "../lib/i18n";
import type { PinItem, SelectedReference } from "../types";

interface PinDetailDrawerProps {
  lang: Lang;
  pin: PinItem | null;
  selectedRef?: SelectedReference;
  onClose: () => void;
  onSaveSelection: (pin: PinItem, note: string, tags: string[]) => Promise<void>;
  onRemoveSelection: (pinId: string) => Promise<void>;
}

export function PinDetailDrawer({
  lang,
  pin,
  selectedRef,
  onClose,
  onSaveSelection,
  onRemoveSelection,
}: PinDetailDrawerProps) {
  const t = STRINGS[lang];
  const [note, setNote] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!pin) return;
    setNote(selectedRef?.note ?? "");
    const initialTags = selectedRef?.tags ?? pin.tags ?? [];
    setTagsText(initialTags.join(", "));
    setLightboxOpen(false);
    setZoom(1);
  }, [pin, selectedRef]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(3.5, +(z + 0.25).toFixed(2)));
      if (e.key === "-") setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
      if (e.key === "0") setZoom(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  if (!pin) return null;

  const isSelected = Boolean(selectedRef);

  const handleSave = async () => {
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await onSaveSelection(pin, note.trim(), tags);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="flex h-full w-full max-w-[460px] flex-col border-l hairline bg-[#141415]">
        <div className="flex h-14 items-center justify-between border-b hairline px-5">
          <div className="truncate text-[14px] font-medium text-[#ededed]">
            Reference inspector
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#a1a1a6] transition-colors duration-150 hover:bg-[#232325] hover:text-[#ededed]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="group relative overflow-hidden rounded-[12px] border hairline bg-[#0a0a0b]">
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setLightboxOpen(true);
              }}
              title={lang === "pt" ? "Clique para ampliar em tela cheia com zoom" : "Click to zoom fullscreen"}
              className="block w-full cursor-zoom-in text-left"
            >
              <img
                src={pin.imageUrl}
                alt={pin.title}
                className="max-h-[340px] w-full object-contain"
              />
              <span className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5 rounded-[6px] border hairline bg-[#0e0e10]/85 px-2.5 py-1 text-[11px] font-medium text-[#f4f4f5] opacity-0 backdrop-blur-sm group-hover:opacity-100">
                <Maximize2 className="h-3 w-3" strokeWidth={1.5} />
                {lang === "pt" ? "Ampliar / Zoom" : "Zoom"}
              </span>
            </button>
          </div>

          <div className="mt-4">
            <h2 className="text-[16px] font-medium text-[#ededed]">{pin.title}</h2>
            {pin.description && (
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#a1a1a6]">
                {pin.description}
              </p>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 rounded-[10px] border hairline bg-[#19191b] p-3.5 text-[12px]">
            <div>
              <dt className="text-[#85858b]">Author</dt>
              <dd className="mt-0.5 truncate text-[#ededed]">{pin.author}</dd>
            </div>
            <div>
              <dt className="text-[#85858b]">Dominant tone</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-[#ededed]">
                {pin.dominantColor && (
                  <span
                    className="h-3 w-3 rounded-[3px] border hairline"
                    style={{ backgroundColor: pin.dominantColor }}
                  />
                )}
                {pin.dominantColor || "None"}
              </dd>
            </div>
            <div>
              <dt className="text-[#85858b]">Pin ID</dt>
              <dd className="mt-0.5 truncate font-mono text-[#a1a1a6]">{pin.id}</dd>
            </div>
            <div>
              <dt className="text-[#85858b]">{t.sourceLabel}</dt>
              <dd className="mt-0.5">
                <button
                  type="button"
                  onClick={() => void openExternalUrl(pin.sourceUrl)}
                  className="inline-flex items-center gap-1 text-[#ededed] hover:underline"
                >
                  {t.openPin}
                  <ExternalLink className="h-3 w-3 text-[#85858b]" strokeWidth={1.5} />
                </button>
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-3">
            <div>
              <label className="block text-[12px] text-[#a1a1a6]">
                Design note for AI
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note what to borrow: sidebar density, card radius, typography scale"
                className="mt-1.5 w-full rounded-[8px] border hairline bg-[#19191b] p-3 text-[13px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#a1a1a6]">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="sidebar, dark ui, typography"
                className="mt-1.5 h-9 w-full rounded-[8px] border hairline bg-[#19191b] px-3 text-[13px] text-[#ededed] placeholder:text-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t hairline px-5 py-4">
          {isSelected ? (
            <button
              type="button"
              onClick={() => onRemoveSelection(pin.id)}
              className="h-9 rounded-[8px] border hairline bg-[#19191b] px-3.5 text-[13px] text-[#e5484d] transition-colors duration-150 hover:bg-[#232325]"
            >
              Remove reference
            </button>
          ) : (
            <span className="text-[12px] text-[#85858b]">Not in AI reference board</span>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex h-9 items-center gap-1.5 rounded-[8px] bg-[#d92d3a] px-4 text-[13px] font-medium text-white btn-primary-highlight hover:bg-[#c42330] disabled:opacity-50"
          >
            {isSelected ? (
              <>
                <Check className="h-4 w-4" strokeWidth={1.75} />
                {t.updateRef}
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" strokeWidth={1.5} />
                {t.selectForAi}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox with Zoom */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-black/92 backdrop-blur-sm"
          onWheel={(e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.2 : -0.2;
            setZoom((z) => Math.max(0.5, Math.min(3.5, +(z + delta).toFixed(2))));
          }}
        >
          <div className="flex h-12 shrink-0 items-center justify-between border-b hairline bg-[#0a0a0b]/90 px-5">
            <span className="truncate text-[13px] font-medium text-[#f4f4f5]">
              {pin.title}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] border hairline bg-[#141416] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
              >
                <ZoomOut className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <span className="w-12 text-center font-mono text-[12px] tabular-nums text-[#f4f4f5]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.25).toFixed(2)))}
                className="flex h-8 w-8 items-center justify-center rounded-[6px] border hairline bg-[#141416] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
              >
                <ZoomIn className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="100%"
                className="flex h-8 w-8 items-center justify-center rounded-[6px] border hairline bg-[#141416] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="ml-2 flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#1c1c1f] text-[#f4f4f5] hover:bg-[#d92d3a]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div
            className="flex flex-1 items-center justify-center overflow-auto p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxOpen(false);
            }}
          >
            <img
              src={pin.imageUrl}
              alt={pin.title}
              onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center center",
              }}
              className="max-h-full max-w-full cursor-zoom-in rounded-[8px] object-contain transition-transform duration-150"
            />
          </div>
        </div>
      )}
    </div>
  );
}
