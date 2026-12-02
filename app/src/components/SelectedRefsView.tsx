// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\SelectedRefsView.tsx
import { useState } from "react";
import { Check, Code2, Copy, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { formatReferencesAsPrompt, openExternalUrl } from "../lib/bridge";
import { STRINGS, type Lang } from "../lib/i18n";
import type { SelectedReference } from "../types";

interface SelectedRefsViewProps {
  lang: Lang;
  references: SelectedReference[];
  onInspect: (ref: SelectedReference) => void;
  onRemove: (pinId: string) => Promise<void>;
  onGoExplore: () => void;
}

export function SelectedRefsView({
  lang,
  references,
  onInspect,
  onRemove,
  onGoExplore,
}: SelectedRefsViewProps) {
  const t = STRINGS[lang];
  const [copied, setCopied] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedSpecId, setExpandedSpecId] = useState<string | null>(null);

  const handleCopyPrompt = async () => {
    const markdown = formatReferencesAsPrompt(references);
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCopySingleJson = async (ref: SelectedReference) => {
    const payload = {
      id: ref.id,
      title: ref.title,
      author: ref.author,
      imageUrl: ref.imageUrl,
      sourceUrl: ref.sourceUrl,
      dominantColor: ref.dominantColor,
      tags: ref.tags,
      note: ref.note,
      uiSpec: ref.uiSpec ?? null,
    };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedId(ref.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-tight text-[#ededed]">
            {t.refsTitle}
          </h1>
          <p className="mt-1 text-[14px] text-[#a1a1a6]">{t.refsSubtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={references.length === 0}
            onClick={handleCopyPrompt}
            className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#19191b] px-4 text-[13px] font-medium text-[#ededed] hover:bg-[#232325] disabled:opacity-40"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#4cc38a]" strokeWidth={1.5} />
                {t.copiedPrompt}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#a1a1a6]" strokeWidth={1.5} />
                {t.copyForAi}
              </>
            )}
          </button>
        </div>
      </div>

      {references.length === 0 ? (
        <div className="rounded-[12px] border hairline bg-[#19191b] p-8">
          <div className="text-[15px] font-medium text-[#ededed]">
            {t.noRefsTitle}
          </div>
          <p className="mt-1.5 max-w-[520px] text-[14px] leading-relaxed text-[#a1a1a6]">
            {t.noRefsBody}
          </p>
          <button
            type="button"
            onClick={onGoExplore}
            className="mt-5 h-9 rounded-[8px] bg-[#ededed] px-4 text-[13px] font-medium text-[#141415] hover:bg-white"
          >
            {t.goExploreBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {references.map((ref) => (
            <article
              key={ref.id}
              className="flex flex-col overflow-hidden rounded-[12px] border hairline bg-[#19191b]"
            >
              <button
                type="button"
                onClick={() => onInspect(ref)}
                className="relative aspect-[16/10] w-full overflow-hidden bg-[#0f0f10] text-left"
              >
                <img
                  src={ref.imageUrl}
                  alt={ref.title}
                  className="h-full w-full object-cover"
                />
              </button>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[14px] font-medium text-[#ededed]">
                      {ref.title}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[12px] text-[#85858b]">
                      <span>{ref.selectedBy === "ai" ? "Picked by AI" : "Picked by you"}</span>
                      {ref.dominantColor && (
                        <>
                          <span>/</span>
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="h-2.5 w-2.5 rounded-[3px] border hairline"
                              style={{ backgroundColor: ref.dominantColor }}
                            />
                            {ref.dominantColor}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {ref.note && (
                  <p className="mt-3 rounded-[8px] border hairline bg-[#141415] px-3 py-2 text-[13px] leading-relaxed text-[#a1a1a6]">
                    {ref.note}
                  </p>
                )}

                {ref.uiSpec && (
                  <div className="mt-3 rounded-[8px] border hairline bg-[#0e0e10]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSpecId((prev) => (prev === ref.id ? null : ref.id))
                      }
                      className="flex w-full items-center justify-between px-3 py-2 text-[12px] font-medium text-[#4ade80] hover:bg-[#141416]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Code2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {lang === "pt" ? "JSON da IA salvo" : "AI JSON spec saved"}
                      </span>
                      <span className="font-mono text-[11px] text-[#6e6e77]">
                        {expandedSpecId === ref.id
                          ? lang === "pt"
                            ? "Ocultar"
                            : "Hide"
                          : lang === "pt"
                            ? "Ver JSON"
                            : "View JSON"}
                      </span>
                    </button>
                    {expandedSpecId === ref.id && (
                      <pre className="max-h-48 overflow-auto border-t hairline p-3 font-mono text-[11px] leading-relaxed text-[#a1a1aa]">
                        {JSON.stringify(ref.uiSpec, null, 2)}
                      </pre>
                    )}
                  </div>
                )}

                {ref.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {ref.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[5px] border hairline bg-[#141415] px-2 py-0.5 font-mono text-[11px] text-[#a1a1a6]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between border-t hairline pt-3 mt-4">
                  <button
                    type="button"
                    onClick={() => void openExternalUrl(ref.sourceUrl)}
                    className="inline-flex items-center gap-1.5 text-[12px] text-[#a1a1a6] hover:text-[#ededed]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Pinterest
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopySingleJson(ref)}
                      title={lang === "pt" ? "Copiar JSON pronto para colar na IA" : "Copy JSON for AI"}
                      className="flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#a1a1a6] hover:bg-[#232325] hover:text-[#ededed]"
                    >
                      {copiedId === ref.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#4ade80]" strokeWidth={1.5} />
                          JSON
                        </>
                      ) : (
                        <>
                          <Code2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          JSON
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspect(ref)}
                      className="flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#a1a1a6] hover:bg-[#232325] hover:text-[#ededed]"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t.editNote}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(ref.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#85858b] transition-colors duration-150 hover:bg-[#232325] hover:text-[#e5484d]"
                      title="Remove reference"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
