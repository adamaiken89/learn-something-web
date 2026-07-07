import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import { getSupabase } from "../lib/supabase";
import { logger } from "../logger";
import { showToast } from "../toast";
import CourseStatsView from "./dashboard/CourseStatsView";
import GlobalStatsView from "./dashboard/GlobalStatsView";

interface CourseStats {
  totalModules: number;
  completedModules: number;
  avgQuizScore: number;
  srsDueCount: number;
  srsTotalCards: number;
  streak: number;
  totalStudyMinutes: number;
  recentSessions: {
    date: string;
    type: string;
    durationMinutes: number;
    score?: number;
    total?: number;
  }[];
}

interface GlobalStats {
  totalCourses: number;
  totalModules: number;
  totalCompletedModules: number;
  streak: number;
  totalStudyMinutes: number;
  courseSummaries: {
    courseID: string;
    courseName: string;
    completed: number;
    total: number;
  }[];
}

interface DashboardPageProps {
  courseID?: string;
  onBack: () => void;
}

export default function DashboardPage({
  courseID,
  onBack,
}: DashboardPageProps) {
  const { t } = useTranslation();
  const [courseStats, setCourseStats] = useState<CourseStats | null>(null);
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }

    async function fetchStats() {
      const client = sb!;
      try {
        if (courseID) {
          const { data: progress } = await client
            .from("user_progress")
            .select("module_id, completed")
            .eq("course_id", courseID);
          const { data: sessions } = await client
            .from("study_sessions")
            .select("*")
            .eq("course_id", courseID)
            .order("created_at", { ascending: false })
            .limit(10);
          const { data: srs } = await client
            .from("srs_cards")
            .select("id, due_date, starred")
            .eq("deck_id", courseID);

          const completedModules =
            progress?.filter((p) => p.completed).length ?? 0;
          const totalModules = progress?.length ?? 0;
          const totalStudyMinutes =
            sessions?.reduce((s, r) => s + (r.duration_seconds ?? 0) / 60, 0) ??
            0;
          const dueCount =
            srs?.filter((c) => new Date(c.due_date) <= new Date()).length ?? 0;

          setCourseStats({
            totalModules,
            completedModules,
            avgQuizScore: 0,
            srsDueCount: dueCount,
            srsTotalCards: srs?.length ?? 0,
            streak: 0,
            totalStudyMinutes: Math.round(totalStudyMinutes),
            recentSessions: (sessions ?? []).map((s) => ({
              date: s.created_at,
              type: s.session_type,
              durationMinutes: Math.round((s.duration_seconds ?? 0) / 60),
              score: s.score,
              total: s.total,
            })),
          });
        } else {
          const { data: progress } = await client
            .from("user_progress")
            .select("course_id, completed");
          const { data: sessions } = await client
            .from("study_sessions")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50);

          const completedMap: Record<string, number> = {};
          const totalMap: Record<string, number> = {};
          for (const row of progress ?? []) {
            totalMap[row.course_id] = (totalMap[row.course_id] ?? 0) + 1;
            if (row.completed)
              completedMap[row.course_id] =
                (completedMap[row.course_id] ?? 0) + 1;
          }

          const courseIDs = Object.keys(totalMap);
          const totalStudyMinutes =
            sessions?.reduce((s, r) => s + (r.duration_seconds ?? 0) / 60, 0) ??
            0;

          setGlobalStats({
            totalCourses: courseIDs.length,
            totalModules: Object.values(totalMap).reduce((a, b) => a + b, 0),
            totalCompletedModules: Object.values(completedMap).reduce(
              (a, b) => a + b,
              0,
            ),
            streak: 0,
            totalStudyMinutes: Math.round(totalStudyMinutes),
            courseSummaries: courseIDs.map((cid) => ({
              courseID: cid,
              courseName: cid,
              completed: completedMap[cid] ?? 0,
              total: totalMap[cid] ?? 0,
            })),
          });
        }
      } catch (err) {
        logger.warn({ err }, "Failed to load stats");
        showToast.error("toast.loadFailed");
      } finally {
        setLoading(false);
      }
    }

    void fetchStats();
  }, [courseID]);

  if (loading) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} title={t("dashboard.title")} />
        <PageContent>
          <div className="text-center text-gray-500 py-12">
            {t("common.loading")}
          </div>
        </PageContent>
      </PageLayout>
    );
  }

  if (courseStats) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} title={t("dashboard.courseStats")} />
        <PageContent>
          <CourseStatsView stats={courseStats} />
        </PageContent>
      </PageLayout>
    );
  }

  if (globalStats) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} title={t("dashboard.globalStats")} />
        <PageContent>
          <GlobalStatsView stats={globalStats} />
        </PageContent>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PageHeader onBack={onBack} title={t("dashboard.title")} />
      <PageContent>
        <div className="text-center text-gray-500 py-12">
          {t("dashboard.noData")}
        </div>
      </PageContent>
    </PageLayout>
  );
}
