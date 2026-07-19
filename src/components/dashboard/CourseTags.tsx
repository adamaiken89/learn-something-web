import { useTranslation } from "react-i18next";

function formatTargetLevel(level: string): string {
  return level
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function CourseTags({
  targetLevel,
  timeHours,
  moduleCount,
}: {
  targetLevel: string;
  timeHours: number;
  moduleCount: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
      <span className="bg-indigo-500/10 text-indigo-300 px-2.5 py-0.5 rounded-full text-[11px] font-medium">
        {formatTargetLevel(targetLevel)}
      </span>
      <span className="bg-slate-700/50 text-slate-400 px-2.5 py-0.5 rounded-full text-[11px]">
        {timeHours}h
      </span>
      <span className="bg-slate-700/50 text-slate-400 px-2.5 py-0.5 rounded-full text-[11px]">
        {t("dashboard.modules", { count: moduleCount })}
      </span>
    </div>
  );
}
