import { useTranslation } from "react-i18next";

import { useViewStore } from "../stores/viewStore";

export default function BackToCourseList() {
  const { t } = useTranslation();
  const replace = useViewStore((s) => s.replace);

  return (
    <button
      onClick={() => replace({ type: "courseList" })}
      className="text-slate-400 hover:text-white transition-colors text-sm shrink-0 px-1"
    >
      <span className="hidden md:inline">{t("common.courseReader")}</span>
      <span className="md:hidden">←</span>
    </button>
  );
}
