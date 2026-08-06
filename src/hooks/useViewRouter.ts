import { useCallback, useEffect, useRef } from "react";

import type { Course } from "../lib/types";
import { useCourseStore } from "../stores/courseStore";
import type { View } from "../stores/viewStore";
import { useViewStore } from "../stores/viewStore";

/**
 * Bidirectional hash-based URL sync for view stack.
 *
 * - On mount: parse `window.location.hash` → construct initial view stack
 * - On view stack change: update hash to match
 * - On popstate (browser back/forward): pop view stack
 */
export default function useViewRouter() {
  const views = useViewStore((s) => s.views);
  const replace = useViewStore((s) => s.replace);
  const courses = useCourseStore((s) => s.courses);

  // Prevent circular: hash change → view change → hash update
  const syncingRef = useRef(false);

  // Serialize view to hash path
  const viewToHash = useCallback((v: View): string => {
    switch (v.type) {
      case "courseList":
        return "#/courses";
      case "moduleList":
        return `#/course/${encodeURIComponent(v.course.id)}`;
      case "lesson":
        return `#/lesson/${encodeURIComponent(v.course.id)}/${encodeURIComponent(v.module.id)}${v.sectionID ? `/${encodeURIComponent(v.sectionID)}` : ""}`;
      case "quiz":
        return `#/quiz/${encodeURIComponent(v.course.id)}/${encodeURIComponent(v.module.id)}`;
      case "review":
        return `#/review/${encodeURIComponent(v.course.id)}`;
      case "userCardReview":
        return `#/cards/${encodeURIComponent(v.course.id)}`;
      case "settings":
        return "#/settings";
      case "bookmarks":
        return "#/bookmarks";
      case "dashboard":
        return v.courseID
          ? `#/dashboard/${encodeURIComponent(v.courseID)}`
          : "#/dashboard";
      case "clozeQuiz":
        return `#/cloze/${encodeURIComponent(v.course.id)}/${encodeURIComponent(v.module.id)}`;
      case "cumulativeQuiz":
        return `#/cumulative/${encodeURIComponent(v.course.id)}${v.cumulativeQuizId ? `/${encodeURIComponent(v.cumulativeQuizId)}` : ""}`;
    }
  }, []);

  // Parse hash → View, looking up Course/Module from loaded data
  const hashToView = useCallback(
    (hash: string, loadedCourses: Course[]): View | null => {
      const path = hash.startsWith("#/") ? hash.slice(2) : "";
      if (!path) return { type: "courseList" };

      const parts = path.split("/").map((p) => decodeURIComponent(p));

      if (parts[0] === "courses") return { type: "courseList" };
      if (parts[0] === "settings") return { type: "settings" };
      if (parts[0] === "bookmarks") return { type: "bookmarks" };
      if (parts[0] === "dashboard")
        return { type: "dashboard", courseID: parts[1] };

      const courseId = parts[1];
      const course = loadedCourses.find((c) => c.id === courseId);
      if (!course) return null;

      if (parts[0] === "course") return { type: "moduleList", course };

      if (parts[0] === "lesson") {
        const mod = course.modules.find((m) => m.id === parts[2]);
        if (!mod) return { type: "moduleList", course };
        return { type: "lesson", course, module: mod, sectionID: parts[3] };
      }

      if (parts[0] === "quiz") {
        const mod = course.modules.find((m) => m.id === parts[2]);
        if (!mod) return { type: "moduleList", course };
        return { type: "quiz", course, module: mod };
      }

      if (parts[0] === "cloze") {
        const mod = course.modules.find((m) => m.id === parts[2]);
        if (!mod) return { type: "moduleList", course };
        return { type: "clozeQuiz", course, module: mod };
      }

      if (parts[0] === "cumulative") {
        return { type: "cumulativeQuiz", course, cumulativeQuizId: parts[2] };
      }

      if (parts[0] === "review") return { type: "review", course };
      if (parts[0] === "cards") return { type: "userCardReview", course };

      return null;
    },
    [],
  );

  // Pop the last view on browser back (smart: falls back to root page)
  useEffect(() => {
    const handlePopState = () => {
      if (syncingRef.current) return;
      useViewStore.getState().back();
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Sync view → hash, but not on initial mount (let initFromURL set it)
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) return;
    if (syncingRef.current) return;
    syncingRef.current = true;
    const last = views[views.length - 1];
    if (last) {
      const hash = viewToHash(last);
      window.history.replaceState(null, "", hash);
    }
    syncingRef.current = false;
  }, [views, viewToHash]);

  // Init from URL on mount
  useEffect(() => {
    if (courses.length === 0) return;
    if (initializedRef.current) return;

    const hash = window.location.hash;
    if (!hash || hash === "#/" || hash === "#") {
      replace({ type: "courseList" });
      initializedRef.current = true;
      return;
    }

    const view = hashToView(hash, courses);
    if (view) {
      replace(view);
    } else {
      replace({ type: "courseList" });
    }
    initializedRef.current = true;
  }, [courses, hashToView, replace]);
}
