import { CheckSquare } from 'lucide-react';

import type { Course } from '../../lib/types';
import { getSupabase } from '../../lib/supabase';
import { useAuthStore } from '../../stores/authStore';
import { countCompleted, useCompletionStore } from '../../stores/completionStore';
import { useViewStore } from '../../stores/viewStore';
import CourseTags from './CourseTags';
import ProgressBar from './ProgressBar';

export default function CourseCard({ course }: { course: Course }) {
  const push = useViewStore((s) => s.push);
  const completed = useCompletionStore((s) => s.completed);
  const totalModules = useCompletionStore((s) => s.totalModules);
  const total = totalModules[course.id] ?? course.modules.length;
  const done = countCompleted(completed, course.id);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const handleClick = async () => {
    const user = useAuthStore.getState().user;
    if (user) {
      const sb = getSupabase();
      if (sb) {
        const { data: sessions } = await sb
          .from('study_sessions')
          .select('*')
          .eq('user_id', user.id)
          .eq('course_id', course.id)
          .order('created_at', { ascending: false })
          .limit(1);
        const last = sessions?.[0];
        if (last) {
          const mod = course.modules.find((m) => m.id === last.module_id);
          if (mod) {
            push({ type: 'lesson', course, module: mod, sectionID: undefined });
            return;
          }
        }
      }
    }
    push({ type: 'lesson', course, module: course.modules[0] });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      void handleClick();
    }
  };

  return (
    <div
      onClick={() => void handleClick()}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      className="text-left bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-indigo-500/30 rounded-lg p-5 transition-all duration-200 group cursor-pointer"
    >
      <h2 className="text-lg font-semibold text-white group-hover:text-indigo-400 transition-colors">
        {course.displayName}
      </h2>
      <CourseTags
        targetLevel={course.targetLevel}
        timeHours={course.timeBudgetHours}
        moduleCount={course.modules.length}
      />
      {total > 0 && <ProgressBar pct={pct} />}
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            push({ type: 'quiz', course, module: course.modules[0] });
          }}
          className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-gray-700/50 text-gray-400 hover:text-gray-200 hover:bg-gray-600/50 transition-colors cursor-pointer"
          title="MCQ"
        >
          <CheckSquare className="w-3 h-3" />
          MCQ
        </button>
      </div>
    </div>
  );
}
