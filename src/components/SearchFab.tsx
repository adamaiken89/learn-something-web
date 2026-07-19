import { useTranslation } from "react-i18next";

import { useSettingsStore } from "../stores/settingsStore";

interface Props {
  onClick: () => void;
}

export default function SearchFab({ onClick }: Props) {
  const { t } = useTranslation();
  const focusMode = useSettingsStore((s) => s.focusMode);

  if (focusMode) return null;

  return (
    <button
      onClick={onClick}
      className="fixed bottom-24 right-5 z-[60] w-9 h-9 rounded-full bg-slate-700/60 hover:bg-slate-600/60 shadow-sm flex items-center justify-center text-slate-400 hover:text-slate-200 transition-all md:bottom-6 backdrop-blur-sm text-xs"
      title={t("app.search")}
    >
      {t("icons.search")}
    </button>
  );
}
