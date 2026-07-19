import { useEffect, useState } from "react";

import { getSupabase } from "../lib/supabase";
import type { GlobalStats, LastSession } from "../lib/types";
import { logger } from "../logger";
import { useAuthStore } from "../stores/authStore";
import { useCourseStore } from "../stores/courseStore";

export function useDashboard() {
  const courses = useCourseStore((s) => s.courses);
  const [lastSession, setLastSession] = useState<LastSession | null>(null);
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      const sb = getSupabase();
      if (!sb || !user) {
        setLoading(false);
        return;
      }
      try {
        const [{ data: sessions }, { data: progress }] = await Promise.all([
          sb
            .from("study_sessions")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1),
          sb
            .from("user_progress")
            .select("course_id, completed")
            .eq("user_id", user.id),
        ]);

        if (cancelled) return;

        // Build last session
        const session = sessions?.[0];
        if (session && courses.length > 0) {
          const c = courses.find((c2) => c2.id === session.course_id);
          const mod = c?.modules.find((m) => m.id === session.module_id);
          if (c && mod) {
            setLastSession({
              course: c,
              module: mod,
              sectionId: "",
              scrollPosition: 0,
              updatedAt: session.created_at,
            });
          }
        }

        // Build global stats
        const completedMap: Record<string, number> = {};
        const totalMap: Record<string, number> = {};
        for (const row of progress ?? []) {
          totalMap[row.course_id] = (totalMap[row.course_id] ?? 0) + 1;
          if (row.completed)
            completedMap[row.course_id] =
              (completedMap[row.course_id] ?? 0) + 1;
        }

        const courseIDs = Object.keys(totalMap);
        const totalStudyMinutes = (sessions ?? []).reduce(
          (s, r) => s + (r.duration_seconds ?? 0) / 60,
          0,
        );

        setGlobalStats({
          totalCourses: courseIDs.length,
          totalModules: Object.values(totalMap).reduce((a, b) => a + b, 0),
          totalCompletedModules: Object.values(completedMap).reduce(
            (a, b) => a + b,
            0,
          ),
          streak: 0,
          totalStudyMinutes: Math.round(totalStudyMinutes),
          courseSummaries: courseIDs.map((cid) => {
            const c = courses.find((c2) => c2.id === cid);
            return {
              courseID: cid,
              courseName: c?.displayName ?? cid,
              completed: completedMap[cid] ?? 0,
              total: totalMap[cid] ?? 0,
              lastStudied: "",
            };
          }),
        });
      } catch (err) {
        logger.warn({ err }, "Failed to load dashboard");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void fetchData();
    return () => {
      cancelled = true;
    };
  }, [courses, user]);

  return { courses, lastSession, globalStats, loading };
}
