"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLiveQuery } from "dexie-react-hooks";
import { Search } from "lucide-react";
import { contentClient } from "@/lib/content/client";
import { db } from "@/lib/db";
import { sortCourses } from "@/lib/sortCourses";
import { useFavouriteIds, useToggleFavourite } from "@/lib/useFavourite";
import { CourseCard } from "@/components/CourseCard";
import { useTranslation } from "react-i18next";

export function LibraryGrid() {
  const { t } = useTranslation();
  const { data: index } = useQuery({ queryKey: ["content-index"], queryFn: contentClient.index });
  const [filter, setFilter] = useState("");
  const [lang, setLang] = useState<"all" | "en" | "yue">("all");
  const [favOnly, setFavOnly] = useState(false);
  const progress = useLiveQuery(() => db.progress.toArray(), []);
  const sessions = useLiveQuery(() => db.studySessions.toArray(), []);
  const favouriteIds = useFavouriteIds();
  const toggleFavourite = useToggleFavourite();

  const doneByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of progress ?? []) if (p.completed) map.set(p.courseId, (map.get(p.courseId) ?? 0) + 1);
    return map;
  }, [progress]);

  const filtered = (index?.courses ?? []).filter((c) => {
    if (favOnly && !favouriteIds.has(c.id)) return false;
    if (lang !== "all" && c.language !== lang) return false;
    if (filter && !c.title.toLowerCase().includes(filter.toLowerCase()) && !c.domain.toLowerCase().includes(filter.toLowerCase()))
      return false;
    return true;
  });

  const courses = useMemo(
    () => sortCourses(filtered, sessions ?? [], progress ?? []),
    [filtered, sessions, progress],
  );

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-[24px] font-bold tracking-tight">{t("libraryPage.title")}</h1>
        <p className="mt-1 text-[14px] text-muted">{t("libraryPage.subtitle")}</p>
      </header>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex min-w-48 flex-1 items-center gap-2 rounded-full border border-line bg-elev px-3.5 py-2">
          <Search size={15} className="text-faint" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t("libraryPage.filterPlaceholder")}
            className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-faint"
          />
        </div>
        {(["all", "en", "yue"] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
              lang === l ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
            }`}
          >
            {l === "all" ? t("lang.all") : l === "yue" ? t("lang.cantonese") : t("lang.english")}
          </button>
        ))}
        <button
          onClick={() => setFavOnly(!favOnly)}
          className={`rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
            favOnly ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
          }`}
        >
          {t("libraryPage.favourites")}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {courses.map((c) => {
          const done = doneByCourse.get(c.id) ?? 0;
          const pct = c.moduleCount ? Math.round((done / c.moduleCount) * 100) : 0;
          return (
            <CourseCard
              key={c.id}
              course={c}
              done={done}
              pct={pct}
              isFavourite={favouriteIds.has(c.id)}
              onToggleFavourite={toggleFavourite}
            />
          );
        })}
      </div>

      {courses.length === 0 && (
        <p className="py-16 text-center text-[14px] text-faint">
          {favOnly ? t("libraryPage.noFavourites") : t("libraryPage.noMatch")}
        </p>
      )}
    </div>
  );
}
