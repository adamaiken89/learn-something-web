import { useEffect } from "react";

import { useCompletionStore } from "../stores/completionStore";
import { useCourseStore } from "../stores/courseStore";

export function useAppInit() {
  const loadCourses = useCourseStore((s) => s.load);

  useEffect(() => {
    void loadCourses().then((courses) => {
      void useCompletionStore.getState().loadAll(courses.map((c) => c.id));
    });
  }, [loadCourses]);
}
