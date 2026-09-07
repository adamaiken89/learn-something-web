"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Fuse from "fuse.js";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { contentClient } from "@/lib/content/client";
import { useTranslation } from "react-i18next";
import { useUI } from "@/stores/ui";
import type { SearchDoc } from "@/lib/content/types";

interface SearchItem {
  courseId: string;
  courseTitle: string;
  moduleSlug: string;
  moduleId: string;
  moduleTitle: string;
  sectionId: string;
  sectionTitle: string;
  text: string;
}

/** Flatten course search docs into section-level items. */
function flatten(docs: SearchDoc[], courseId: string, courseTitle: string): SearchItem[] {
  return docs.flatMap((doc) =>
    doc.sections.map((s) => ({
      courseId,
      courseTitle,
      moduleSlug: doc.moduleSlug,
      moduleId: doc.moduleId,
      moduleTitle: doc.moduleTitle,
      sectionId: s.id,
      sectionTitle: s.heading,
      text: s.text,
    })),
  );
}

export function SearchOverlay() {
  const { searchOpen, closeSearch } = useUI();
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: index } = useQuery({
    queryKey: ["content-index"],
    queryFn: contentClient.index,
    enabled: searchOpen,
  });

  const { data: allItems } = useQuery({
    queryKey: ["search-all"],
    enabled: searchOpen,
    staleTime: Infinity,
    queryFn: async () => {
      const courses = index?.courses ?? [];
      const results = await Promise.all(
        courses.map(async (c) => flatten(await contentClient.search(c.id).catch(() => []), c.id, c.title)),
      );
      return results.flat();
    },
  });

  const fuse = useMemo(
    () =>
      allItems
        ? new Fuse(allItems, {
            keys: [
              { name: "sectionTitle", weight: 2 },
              { name: "moduleTitle", weight: 1.5 },
              { name: "text", weight: 1 },
            ],
            threshold: 0.4,
            ignoreLocation: true,
            includeMatches: true,
          })
        : null,
    [allItems],
  );

  const results = useMemo(() => {
    if (!query.trim() || !fuse) return [];
    return fuse.search(query).slice(0, 12);
  }, [query, fuse]);

  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [searchOpen]);

  if (!searchOpen) return null;

  const go = (r: SearchItem) => {
    closeSearch();
    router.push(`/course/${r.courseId}/${r.moduleSlug}#${r.sectionId}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={closeSearch}>
      <div
        className="mx-auto mt-[12vh] w-[min(92vw,640px)] overflow-hidden rounded-2xl border border-line bg-elev shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search size={18} className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setSelected((s) => Math.min(s + 1, results.length - 1));
              if (e.key === "ArrowUp") setSelected((s) => Math.max(s - 1, 0));
              if (e.key === "Enter" && results[selected]) go(results[selected].item);
              if (e.key === "Escape") closeSearch();
            }}
            placeholder={t("nav.searchPlaceholder")}
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <button onClick={closeSearch} aria-label={t("nav.closeSearch")} className="text-muted hover:text-fg">
            <X size={18} />
          </button>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-1.5">
          {results.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-faint">
              {query ? t("nav.noMatches") : allItems ? t("nav.typeToSearch") : t("nav.loadingIndex")}
            </li>
          )}
          {results.map((r, i) => (
            <li key={`${r.item.courseId}-${r.item.moduleSlug}-${r.item.sectionId}`}>
              <button
                onClick={() => go(r.item)}
                onMouseEnter={() => setSelected(i)}
                className={`w-full rounded-lg px-3 py-2.5 text-left ${i === selected ? "bg-hover" : ""}`}
              >
                <div className="text-[14px] font-medium">{r.item.sectionTitle}</div>
                <div className="mt-0.5 line-clamp-1 text-[12.5px] text-muted">
                  {r.item.courseTitle} · {r.item.moduleTitle}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
