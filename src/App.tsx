import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import SearchFab from "./components/SearchFab";
import SearchOverlay from "./components/SearchOverlay";
import { useAppInit } from "./hooks/useAppInit";
import { useShortcuts } from "./hooks/useShortcuts";
import useViewRouter from "./hooks/useViewRouter";
import type { Course } from "./lib/types";
import BookmarksPage from "./pages/BookmarksPage";
import CourseListPage from "./pages/CourseListPage";
import DashboardPage from "./pages/DashboardPage";
import LessonPage from "./pages/LessonPage";
import ModuleListPage from "./pages/ModuleListPage";
import QuizPage from "./pages/QuizPage";
import ReviewPage from "./pages/ReviewPage";
import SettingsPage from "./pages/SettingsPage";
import UserCardReviewPage from "./pages/UserCardReviewPage";
import { useAuthStore } from "./stores/authStore";
import { useViewStore } from "./stores/viewStore";

export default function App() {
  const { t } = useTranslation();
  const views = useViewStore((s) => s.views);
  const replace = useViewStore((s) => s.replace);
  const pop = useViewStore((s) => s.pop);
  const currentView = views[views.length - 1];

  const [searchOpen, setSearchOpen] = useState(false);

  useAppInit();
  useViewRouter();

  // Auth init on mount
  const initializeAuth = useAuthStore((s) => s.initialize);
  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);

  useShortcuts("global", {
    search: () => setSearchOpen((o) => !o),
  });

  if (!currentView) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-400 flex items-center justify-center">
        {t("common.loading")}
      </div>
    );
  }

  const viewContent = (() => {
    switch (currentView.type) {
      case "courseList":
        return <CourseListPage />;
      case "moduleList":
        return <ModuleListPage course={currentView.course} />;
      case "lesson":
        return (
          <LessonPage
            course={currentView.course}
            module={currentView.module}
            onBack={() =>
              replace({ type: "moduleList", course: currentView.course })
            }
          />
        );
      case "quiz":
      case "clozeQuiz":
        return (
          <QuizPage
            courseId={currentView.course.id}
            moduleId={currentView.module.id}
            onBack={pop}
          />
        );
      case "cumulativeQuiz":
        return (() => {
          const cumulative = currentView as {
            type: "cumulativeQuiz";
            course: Course;
            cumulativeQuizId?: string;
          };
          return (
            <QuizPage
              courseId={cumulative.course.id}
              moduleId={cumulative.course.modules[0]?.id ?? ""}
              onBack={pop}
            />
          );
        })();
      case "review":
        return <ReviewPage courseId={currentView.course.id} onBack={pop} />;
      case "userCardReview":
        return (
          <UserCardReviewPage courseId={currentView.course.id} onBack={pop} />
        );
      case "settings":
        return <SettingsPage onBack={pop} />;
      case "bookmarks":
        return <BookmarksPage onBack={pop} />;
      case "dashboard":
        return <DashboardPage courseID={currentView.courseID} onBack={pop} />;
      default:
        return <CourseListPage />;
    }
  })();

  return (
    <>
      {viewContent}
      <SearchFab onClick={() => setSearchOpen(true)} />
      {searchOpen && <SearchOverlay onClose={handleCloseSearch} />}
    </>
  );
}
