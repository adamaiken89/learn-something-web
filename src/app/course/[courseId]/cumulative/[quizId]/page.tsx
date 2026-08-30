import { QuizRunner } from "@/components/QuizRunner";

export default async function CumulativeQuizPage({
  params,
}: {
  params: Promise<{ courseId: string; quizId: string }>;
}) {
  const { courseId, quizId } = await params;
  return (
    <div className="pt-6">
      <QuizRunner courseId={courseId} moduleSlug="" quizType="cumulative" quizId={quizId} />
    </div>
  );
}
