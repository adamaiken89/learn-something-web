import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import CourseSwitcher from "../components/CourseSwitcher";
import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import { getSupabase } from "../lib/supabase";
import type { Bookmark } from "../lib/types";
import { useCourseStore } from "../stores/courseStore";
import { useViewStore } from "../stores/viewStore";

interface Props {
  onBack: () => void;
}

export default function BookmarksPage({ onBack }: Props) {
  const replace = useViewStore((s) => s.replace);
  const { t } = useTranslation();
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const courses = useCourseStore((s) => s.courses);
  const loadCourses = useCourseStore((s) => s.load);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    void sb
      .from("bookmarks")
      .select("*")
      .then(({ data }) => {
        setBookmarks(data ?? []);
        setLoading(false);
      });
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("bookmarks").delete().eq("id", id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleOpen = (
    courseID: string,
    moduleID: string,
    sectionID: string | null,
  ) => {
    const course = courses.find((c) => c.id === courseID);
    if (!course) return;
    const mod = course.modules.find((m) => m.id === moduleID);
    if (!mod) {
      replace({ type: "moduleList", course });
      return;
    }
    replace({
      type: "lesson",
      course,
      module: mod,
      sectionID: sectionID ?? undefined,
    });
  };

  if (loading)
    return (
      <div className="p-8 text-center text-slate-400">
        {t("bookmarks.loadingBookmarks")}
      </div>
    );

  return (
    <PageLayout>
      <PageHeader
        onBack={onBack}
        center={
          <CourseSwitcher
            onSelect={(course) => replace({ type: "moduleList", course })}
          />
        }
        hideHeaderActions
      />
      <PageContent>
        {bookmarks.length === 0 ? (
          <p className="text-center text-slate-500 py-12">
            {t("bookmarks.noBookmarks")}
          </p>
        ) : (
          <div className="space-y-3">
            {bookmarks.map((b) => {
              const course = courses.find((c) => c.id === b.courseID);
              return (
                <div
                  key={b.id}
                  className="bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl transition-colors group relative"
                >
                  <button
                    onClick={() =>
                      handleOpen(b.courseID, b.moduleID, b.sectionID)
                    }
                    className="w-full text-left p-4 pr-10"
                  >
                    <h3 className="text-sm font-medium text-indigo-300">
                      {b.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {course?.displayName ?? b.courseID}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {course?.modules.find((m) => m.id === b.moduleID)?.name ??
                        ""}
                      {b.sectionID
                        ? t("bookmarks.sectionLabel")
                        : t("bookmarks.moduleLabel")}
                    </p>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {new Date(b.createdAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    onClick={(e) => {
                      void handleDelete(e, b.id);
                    }}
                    className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 px-2 py-0.5 text-xs bg-red-800 hover:bg-red-700 rounded transition-all"
                    title={t("common.deleteBookmark")}
                  >
                    {t("common.delete")}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </PageContent>
    </PageLayout>
  );
}
