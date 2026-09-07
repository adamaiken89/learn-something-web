import { useCallback, useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";

export function useFavouriteIds() {
  const favourites = useLiveQuery(() => db.favourites.toArray(), []);
  return useMemo(() => new Set(favourites?.map((f) => f.courseId) ?? []), [favourites]);
}

export function useToggleFavourite() {
  const ids = useFavouriteIds();
  return useCallback(
    async (courseId: string) => {
      if (ids.has(courseId)) {
        await db.favourites.delete(courseId);
      } else {
        await db.favourites.put({ courseId, createdAt: new Date().toISOString() });
      }
    },
    [ids],
  );
}
