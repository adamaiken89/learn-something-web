import { ReviewPageClient } from "@/components/ReviewPageClient";

export default function CourseReviewPage({ params }: { params: Promise<{ courseId: string }> }) {
  return <ReviewPageClient params={params} />;
}
