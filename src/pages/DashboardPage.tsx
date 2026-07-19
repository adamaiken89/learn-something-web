import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import CourseGrid from "../components/dashboard/CourseGrid";
import EmptyState from "../components/dashboard/EmptyState";
import ResumeCard from "../components/dashboard/ResumeCard";
import StatsBar from "../components/dashboard/StatsBar";
import { useDashboard } from "../hooks/useDashboard";
import PageContent from "../layouts/PageContent";
import PageHeader from "../layouts/PageHeader";
import PageLayout from "../layouts/PageLayout";
import { useAuthStore } from "../stores/authStore";
import { useCourseStore } from "../stores/courseStore";

interface DashboardPageProps {
  courseID?: string;
  onBack: () => void;
}

export default function DashboardPage({ onBack }: DashboardPageProps) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const loadCourses = useCourseStore((s) => s.load);
  const { courses, lastSession, globalStats, loading } = useDashboard();
  const loaded = useCourseStore((s) => s.loaded);

  useEffect(() => {
    if (!loaded) void loadCourses();
  }, [loaded, loadCourses]);

  if (loading || !loaded) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} title={t("dashboard.title")} />
        <PageContent>
          <div className="text-center text-slate-500 py-12">
            {t("common.loading")}
          </div>
        </PageContent>
      </PageLayout>
    );
  }

  if (courses.length === 0) {
    return (
      <PageLayout>
        <PageHeader onBack={onBack} title={t("dashboard.title")} />
        <PageContent>
          <EmptyState />
        </PageContent>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PageHeader onBack={onBack} title={t("dashboard.title")} />
      <PageContent>
        {user && lastSession && <ResumeCard lastSession={lastSession} />}
        {user && globalStats && <StatsBar stats={globalStats} />}
        <CourseGrid />
      </PageContent>
    </PageLayout>
  );
}
