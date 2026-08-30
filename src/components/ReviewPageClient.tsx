"use client";

import { useEffect, useState } from "react";
import { ReviewSession } from "@/components/ReviewSession";

export function ReviewPageClient({ courseId, params }: { courseId?: string | null; params?: Promise<{ courseId: string }> }) {
  const [id, setId] = useState<string | null>(courseId ?? null);
  useEffect(() => {
    if (params) params.then((p) => setId(p.courseId));
  }, [params]);
  return (
    <div className="pt-8">
      <ReviewSession courseId={id} />
    </div>
  );
}
