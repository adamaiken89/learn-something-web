import { useState } from "react";
import { useTranslation } from "react-i18next";

import * as gemini from "../../lib/gemini";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useSettingsStore } from "../../stores/settingsStore";

export default function AITab() {
  const { t } = useTranslation();
  const content = useLessonViewStore((s) => s.content);
  const hasApiKey = useSettingsStore((s) => s.hasApiKey);
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!question.trim()) return;
    setLoading(true);
    setResponse("");
    try {
      const res = await gemini.ask(question.trim(), content);
      setResponse(res);
    } catch {
      setResponse(t("studyTools.aiError"));
    } finally {
      setLoading(false);
    }
  };

  if (!hasApiKey) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("studyTools.aiError")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder={t("studyTools.askQuestion")}
        className="w-full bg-slate-800 border border-slate-600 rounded text-xs p-2 text-slate-200 placeholder-slate-500 resize-none h-20 focus:outline-none focus:border-indigo-500"
      />
      <button
        onClick={() => void handleAsk()}
        disabled={!question.trim() || loading}
        className="w-full py-1 text-xs bg-indigo-700 hover:bg-indigo-600 rounded disabled:opacity-40"
      >
        {loading ? t("studyTools.thinking") : t("studyTools.ask")}
      </button>
      {response && (
        <div className="bg-slate-800 border border-slate-700 rounded p-2">
          <p className="text-xs text-slate-300 whitespace-pre-wrap">
            {response}
          </p>
        </div>
      )}
    </div>
  );
}
