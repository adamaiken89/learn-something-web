import Link from "next/link";
import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ContentIndex } from "@/lib/content/types";

type CourseItem = ContentIndex["courses"][number];

interface CourseCardProps {
  course: CourseItem;
  done: number;
  pct: number;
  isFavourite: boolean;
  onToggleFavourite: (courseId: string) => void;
}

export function CourseCard({ course, done, pct, isFavourite, onToggleFavourite }: CourseCardProps) {
  const { t } = useTranslation();
  const c = course;

  return (
    <Link href={`/course/${c.id}`} className="rounded-2xl border border-line bg-elev p-4 transition-colors hover:bg-hover">
      <div className="flex items-baseline justify-between gap-2">
        <div className="line-clamp-2 text-[14.5px] font-semibold" title={c.title}>
          {c.title}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {pct > 0 && <span className="text-[12px] font-medium tabular-nums text-accent">{pct}%</span>}
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleFavourite(c.id); }}
            className="text-faint transition-colors hover:text-accent"
            aria-label={isFavourite ? t("libraryPage.unfavourite") : t("libraryPage.favourite")}
          >
            <Star size={15} fill={isFavourite ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
      <div className="mt-0.5 text-[12px] text-faint">
        {c.domain} · {c.moduleCount} {t("dashboard.modules")} · ~{Math.round(c.timeBudgetHours)}h
        {c.language === "yue" && <> · {t("lang.cantonese")}</>}
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-hover">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
    </Link>
  );
}
