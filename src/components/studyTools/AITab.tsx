import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import * as gemini from "../../lib/gemini";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSettingsStore } from "../../stores/settingsStore";

interface QAPair {
  question: string;
  answer: string;
  error: boolean;
}

export default function AITab() {
  const { t } = useTranslation();
  const content = useLessonViewStore((s) => s.content);
  const hasApiKey = useSettingsStore((s) => s.hasApiKey);
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<QAPair[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const quickPrompts = [
    t("studyTools.aiQuickSummarise"),
    t("studyTools.aiQuickExplain"),
    t("studyTools.aiQuickQuiz"),
  ];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [history, loading]);

  const handleAsk = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setQuestion("");
    setLoading(true);
    try {
      const res = await gemini.ask(trimmed, content);
      setHistory((h) => [...h, { question: trimmed, answer: res, error: false }]);
    } catch {
      setHistory((h) => [
        ...h,
        { question: trimmed, answer: t("studyTools.aiError"), error: true },
      ]);
    } finally {
      setLoading(false);
      taRef.current?.focus();
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleAsk(question);
    }
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1200);
    } catch {
      // ignore
    }
  };

  if (!hasApiKey) {
    return (
      <div className="px-4 py-8 text-center space-y-2">
        <div className="text-2xl text-slate-600">✦</div>
        <p className="text-xs text-slate-400">{t("studyTools.aiError")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {history.length === 0 && !loading && (
          <div className="px-1 py-6 text-center space-y-3">
            <div className="text-2xl text-slate-600">✦</div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-[220px] mx-auto">
              {t("studyTools.aiEmpty")}
            </p>
            <div className="flex flex-wrap gap-1.5 justify-center pt-1">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => void handleAsk(p)}
                  className="text-[10px] px-2 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-300 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-600 pt-2 leading-relaxed max-w-[220px] mx-auto">
              {t("studyTools.aiHint")}
            </p>
          </div>
        )}

        {history.map((pair, i) => (
          <div key={i} className="space-y-1.5">
            <div className="flex justify-end">
              <div className="max-w-[85%] bg-indigo-600/20 border border-indigo-500/30 rounded-lg rounded-tr-sm px-2.5 py-1.5">
                <p className="text-xs text-indigo-100 break-words">{pair.question}</p>
              </div>
            </div>
            <div className="flex justify-start">
              <div
                className={`max-w-[90%] rounded-lg rounded-tl-sm px-2.5 py-1.5 border ${
                  pair.error
                    ? "bg-red-900/20 border-red-700/50"
                    : "bg-slate-800 border-slate-700/70"
                }`}
              >
                <p className="text-xs text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                  {pair.answer}
                </p>
                <div className="flex justify-end mt-1">
                  <button
                    onClick={() => void handleCopy(pair.answer, i)}
                    className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {copiedIdx === i ? t("studyTools.aiCopied") : t("studyTools.aiCopy")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 border border-slate-700/70 rounded-lg rounded-tl-sm px-3 py-2 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
              <span
                className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"
                style={{ animationDelay: "150ms" }}
              />
              <span
                className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"
                style={{ animationDelay: "300ms" }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate-700/70 bg-slate-900/60 p-2">
        <div className="flex items-end gap-1.5">
          <textarea
            ref={taRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKey}
            placeholder={t("studyTools.askQuestion")}
            rows={2}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-md text-xs p-2 text-slate-100 placeholder-slate-500 resize-none focus:outline-none focus:border-indigo-500 transition-colors"
            disabled={loading}
          />
          <button
            onClick={() => void handleAsk(question)}
            disabled={!question.trim() || loading}
            className="shrink-0 px-3 py-2 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-md transition-colors"
            aria-label={t("studyTools.aiSend")}
            title={t("studyTools.aiSend")}
          >
            {loading ? t("studyTools.aiSending") : "↑"}
          </button>
        </div>
        {history.length > 0 && (
          <button
            onClick={() => setHistory([])}
            className="text-[10px] text-slate-500 hover:text-slate-300 mt-1.5 ml-1 transition-colors"
          >
            {t("studyTools.aiClear")}
          </button>
        )}
      </div>
    </div>
  );
}
