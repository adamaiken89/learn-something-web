import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAppInit } from './hooks/useAppInit';
import { useShortcuts } from './hooks/useShortcuts';
import { useViewStore } from './stores/viewStore';
import { useAuthStore } from './stores/authStore';
import CourseListPage from './pages/CourseListPage';
import ModuleListPage from './pages/ModuleListPage';
import LessonPage from './pages/LessonPage';

export default function App() {
  const { t } = useTranslation();
  const views = useViewStore((s) => s.views);
  const replace = useViewStore((s) => s.replace);
  const currentView = views[views.length - 1];
  const initializeAuth = useAuthStore((s) => s.initialize);
  const authInitialized = useAuthStore((s) => s.initialized);

  const [loading, setLoading] = useState(true);

  useAppInit();

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (!authInitialized) return;
    if (currentView) {
      setLoading(false);
      return;
    }
    replace({ type: 'courseList' });
    setLoading(false);
  }, [currentView, replace, authInitialized]);

  useShortcuts('global', {
    search: () => {},
  });

  if (loading || !currentView) {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-400 flex items-center justify-center">
        {t('common.loading')}
      </div>
    );
  }

  const viewContent = (() => {
    switch (currentView.type) {
      case 'courseList':
        return <CourseListPage />;
      case 'moduleList':
        return <ModuleListPage course={currentView.course} />;
      case 'lesson':
        return (
          <LessonPage
            course={currentView.course}
            module={currentView.module}
            onBack={() => replace({ type: 'moduleList', course: currentView.course })}
          />
        );
      default:
        return <CourseListPage />;
    }
  })();

  return <>{viewContent}</>;
}
