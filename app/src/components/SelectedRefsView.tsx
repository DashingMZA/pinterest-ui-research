// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src\components\SelectedRefsView.tsx
import { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Pencil,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatReferencesAsPrompt, openExternalUrl } from "../lib/bridge";
import { STRINGS, type Lang } from "../lib/i18n";
import type { AiClientId, SelectedReference } from "../types";

interface SelectedRefsViewProps {
  lang: Lang;
  aiClient: AiClientId;
  pendingSpecRequests: string[];
  references: SelectedReference[];
  onInspect: (ref: SelectedReference) => void;
  onRemove: (pinId: string) => Promise<void>;
  onRequestAiSpec: (ref: SelectedReference) => Promise<void>;
  onSendToAi: (refs: SelectedReference[]) => Promise<void>;
  onGoExplore: () => void;
}

const CLIENT_LABELS: Record<AiClientId, string> = {
  antigravity: "Antigravity",
  cursor: "Cursor",
  claude_desktop: "Claude",
  windsurf: "Windsurf",
  claude_web: "Claude Web",
  chatgpt: "ChatGPT",
};

export function SelectedRefsView({
  lang,
  aiClient,
  pendingSpecRequests,
  references,
  onInspect,
  onRemove,
  onRequestAiSpec,
  onSendToAi,
  onGoExplore,
}: SelectedRefsViewProps) {
  const t = STRINGS[lang];
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [copiedBatch, setCopiedBatch] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCtxId, setCopiedCtxId] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  const [expandedSpecId, setExpandedSpecId] = useState<string | null>(null);

  const clientLabel = CLIENT_LABELS[aiClient] ?? "AI";
  const pendingSet = new Set(pendingSpecRequests);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const targetRefs =
    checkedIds.size > 0
      ? references.filter((r) => checkedIds.has(r.id))
      : references;

  const handleCopyPrompt = async () => {
    const markdown = formatReferencesAsPrompt(targetRefs);
    await navigator.clipboard.writeText(markdown);
    setCopiedBatch(true);
    setTimeout(() => setCopiedBatch(false), 1800);
  };

  const handleCopySingleContext = async (ref: SelectedReference) => {
    const markdown = formatReferencesAsPrompt([ref]);
    await navigator.clipboard.writeText(markdown);
    setCopiedCtxId(ref.id);
    setTimeout(() => setCopiedCtxId(null), 1800);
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

  const handleTriggerGenerateSpec = async (ref: SelectedReference) => {
    await onRequestAiSpec(ref);
    setSentId(ref.id);
    setTimeout(() => setSentId(null), 2600);
  };

  const handleTriggerSend = async (ref: SelectedReference) => {
    await onSendToAi([ref]);
    setSentId(ref.id);
    setTimeout(() => setSentId(null), 2600);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-tight text-[#f4f4f5]">
            {t.refsTitle}
          </h1>
          <p className="mt-1 text-[14px] text-[#a1a1aa]">{t.refsSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {checkedIds.size > 0 && (
            <button
              type="button"
              onClick={() => setCheckedIds(new Set())}
              className="h-9 rounded-[8px] border hairline bg-[#141416] px-3 text-[12px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
            >
              {lang === "pt"
                ? `Limpar seleção (${checkedIds.size})`
                : `Clear selection (${checkedIds.size})`}
            </button>
          )}
          <button
            type="button"
            disabled={references.length === 0}
            onClick={handleCopyPrompt}
            className="flex h-9 items-center gap-2 rounded-[8px] border hairline bg-[#141416] px-4 text-[13px] font-medium text-[#f4f4f5] hover:bg-[#1c1c1f] disabled:opacity-40"
          >
            {copiedBatch ? (
              <>
                <Check className="h-4 w-4 text-[#4ade80]" strokeWidth={1.5} />
                {t.copiedPrompt}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#a1a1aa]" strokeWidth={1.5} />
                {checkedIds.size > 0
                  ? lang === "pt"
                    ? `Copiar selecionadas (${checkedIds.size})`
                    : `Copy selected (${checkedIds.size})`
                  : lang === "pt"
                    ? `Copiar todas (${references.length})`
                    : `Copy all (${references.length})`}
              </>
            )}
          </button>
          {references.length > 0 && (
            <button
              type="button"
              onClick={() => void onSendToAi(targetRefs)}
              className="flex h-9 items-center gap-2 rounded-[8px] bg-[#d92d3a] px-4 text-[13px] font-medium text-white btn-primary-highlight hover:bg-[#c42330]"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
              {lang === "pt"
                ? `Enviar para ${clientLabel}`
                : `Send to ${clientLabel}`}
            </button>
          )}
        </div>
      </div>

      {references.length === 0 ? (
        <div className="rounded-[14px] border hairline bg-[#141416] p-8">
          <div className="text-[15px] font-medium text-[#f4f4f5]">
            {t.noRefsTitle}
          </div>
          <p className="mt-1.5 max-w-[520px] text-[14px] leading-relaxed text-[#a1a1aa]">
            {t.noRefsBody}
          </p>
          <button
            type="button"
            onClick={onGoExplore}
            className="mt-5 h-9 rounded-[8px] bg-[#f4f4f5] px-4 text-[13px] font-medium text-[#0a0a0b] hover:bg-white"
          >
            {t.goExploreBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {references.map((ref) => {
            const isChecked = checkedIds.has(ref.id);
            const isPending = pendingSet.has(ref.id) && !ref.uiSpec;
            return (
              <article
                key={ref.id}
                className={`flex flex-col overflow-hidden rounded-[14px] border bg-[#141416] ${
                  isChecked ? "border-[#d92d3a]" : "hairline"
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0a0a0b]">
                  <button
                    type="button"
                    onClick={() => onInspect(ref)}
                    className="block h-full w-full text-left"
                  >
                    <img
                      src={ref.imageUrl}
                      alt={ref.title}
                      className="h-full w-full object-cover"
                    />
                  </button>

                  {/* Selective copy checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleCheck(ref.id)}
                    title={
                      lang === "pt"
                        ? "Marcar apenas esta referência para copiar/enviar"
                        : "Select this reference for targeted copy/send"
                    }
                    className={`absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded-[6px] border ${
                      isChecked
                        ? "border-[#d92d3a] bg-[#d92d3a] text-white"
                        : "border-white/20 bg-[#0e0e10]/85 text-transparent backdrop-blur-sm hover:border-white/40"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="min-w-0">
                    <h2 className="truncate text-[14px] font-medium text-[#f4f4f5]">
                      {ref.title}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[12px] text-[#6e6e77]">
                      <span>
                        {ref.selectedBy === "ai" ? t.pickedByAi : t.pickedByYou}
                      </span>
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

                  {ref.note && (
                    <p className="mt-3 rounded-[8px] border hairline bg-[#0e0e10] px-3 py-2 text-[12.5px] leading-relaxed text-[#a1a1aa]">
                      {ref.note}
                    </p>
                  )}

                  {/* AI JSON Spec section or Generate JSON action */}
                  {ref.uiSpec ? (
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
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleTriggerGenerateSpec(ref)}
                      className={`mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border text-[12px] font-medium ${
                        isPending
                          ? "border-[#4ade80]/30 bg-[#4ade80]/10 text-[#4ade80]"
                          : "border-white/10 bg-[#1c1c1f] text-[#f4f4f5] hover:border-[#d92d3a]/60 hover:bg-[#242428]"
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {sentId === ref.id
                        ? lang === "pt"
                          ? `Prompt copiado — cole no ${clientLabel}`
                          : `Prompt copied — paste in ${clientLabel}`
                        : isPending
                          ? lang === "pt"
                            ? `Aguardando JSON do ${clientLabel}`
                            : `Waiting for ${clientLabel} JSON`
                          : lang === "pt"
                            ? `Gerar JSON no ${clientLabel}`
                            : `Generate JSON in ${clientLabel}`}
                    </button>
                  )}

                  {/* When JSON exists, offer 1-click Send Image + JSON to AI */}
                  {ref.uiSpec && (
                    <button
                      type="button"
                      onClick={() => void handleTriggerSend(ref)}
                      className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#d92d3a] text-[12px] font-medium text-white btn-primary-highlight hover:bg-[#c42330]"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {sentId === ref.id
                        ? lang === "pt"
                          ? `Enviado — cole no ${clientLabel}`
                          : `Copied — paste in ${clientLabel}`
                        : lang === "pt"
                          ? `Enviar imagem + JSON para ${clientLabel}`
                          : `Send image + JSON to ${clientLabel}`}
                    </button>
                  )}

                  {ref.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ref.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-[5px] border hairline bg-[#0e0e10] px-2 py-0.5 font-mono text-[11px] text-[#a1a1aa]"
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
                      className="inline-flex items-center gap-1.5 text-[12px] text-[#a1a1aa] hover:text-[#f4f4f5]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Pinterest
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleCopySingleContext(ref)}
                        title={
                          lang === "pt"
                            ? "Copiar contexto só desta referência"
                            : "Copy context of this reference only"
                        }
                        className="flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
                      >
                        {copiedCtxId === ref.id ? (
                          <Check className="h-3.5 w-3.5 text-[#4ade80]" strokeWidth={1.5} />
                        ) : (
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopySingleJson(ref)}
                        title={lang === "pt" ? "Copiar JSON" : "Copy JSON"}
                        className="flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
                      >
                        {copiedId === ref.id ? (
                          <Check className="h-3.5 w-3.5 text-[#4ade80]" strokeWidth={1.5} />
                        ) : (
                          <Code2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspect(ref)}
                        title={t.editNote}
                        className="flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(ref.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#6e6e77] hover:bg-[#1c1c1f] hover:text-[#ef4444]"
                        title={t.removeRef}
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
