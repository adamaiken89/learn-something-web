"use client";

import { useTranslation } from "react-i18next";

export function CourseChips({
  targetLevel,
  moduleCount,
  timeBudgetHours,
  language,
}: {
  targetLevel: string;
  moduleCount: number;
  timeBudgetHours: number;
  language: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
      <span className="rounded-full border border-line px-2.5 py-0.5 capitalize">{targetLevel}</span>
      <span className="rounded-full border border-line px-2.5 py-0.5">
        {moduleCount} {t("dashboard.modules")}
      </span>
      <span className="rounded-full border border-line px-2.5 py-0.5">~{Math.round(timeBudgetHours)}h</span>
      {language === "yue" && <span className="rounded-full border border-line px-2.5 py-0.5">{t("lang.cantonese")}</span>}
    </div>
  );
}

export function Prerequisites({ items }: { items: string[] }) {
  const { t } = useTranslation();
  if (!items.length) return null;
  return (
    <div className="mt-10 rounded-xl border border-line bg-elev p-4 text-[13px] text-muted">
      <span className="font-medium text-fg">{t("lesson.prerequisites")}: </span>
      {items.join(" · ")}
    </div>
  );
}
