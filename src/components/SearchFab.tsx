import { useTranslation } from "react-i18next";

import { useSettingsStore } from "../stores/settingsStore";
import { useViewStore } from "../stores/viewStore";

interface Props {
  onClick: () => void;
}

export default function SearchFab({ onClick }: Props) {
  const { t } = useTranslation();
  const focusMode = useSettingsStore((s) => s.focusMode);
  const view = useViewStore((s) => s.views[s.views.length - 1]);
  const onLesson = view?.type === "lesson" || view?.type === "quiz";

  if (focusMode) return null;

  return (
    <button
      onClick={onClick}
      className={`fixed right-5 z-[60] w-9 h-9 rounded-full bg-slate-700/60 hover:bg-slate-600/60 shadow-sm flex items-center justify-center text-slate-400 hover:text-slate-200 transition-all backdrop-blur-sm text-xs ${
        onLesson ? "bottom-24" : "bottom-6"
      } md:bottom-6`}
      title={t("app.search")}
    >
      {t("icons.search")}
    </button>
  );
}
