import { QuizRunner } from "@/components/QuizRunner";

export default async function QuizPage({
  params,
}: {
  params: Promise<{ courseId: string; moduleSlug: string }>;
}) {
  const { courseId, moduleSlug } = await params;
  return (
    <div className="pt-6">
      <QuizRunner courseId={courseId} moduleSlug={moduleSlug} quizType="mcq" quizId={null} />
    </div>
  );
}
