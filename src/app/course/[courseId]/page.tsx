import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getContentIndex, getManifest } from "@/lib/content/server";
import { ModuleList } from "@/components/ModuleList";
import { CumulativeQuizList } from "@/components/CumulativeQuizList";
import { CourseChips, Prerequisites } from "@/components/CourseIntro";
import { ResumeButton } from "@/components/ResumeButton";

interface Props {
  params: Promise<{ courseId: string }>;
}

export async function generateStaticParams() {
  const index = await getContentIndex();
  return index.courses.map((c) => ({ courseId: c.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId } = await params;
  const manifest = await getManifest(courseId);
  return { title: manifest?.title ?? "Course" };
}

export default async function CoursePage({ params }: Props) {
  const { courseId } = await params;
  const manifest = await getManifest(courseId);
  if (!manifest) notFound();

  return (
    <div className="pt-4">
      <header className="mb-8">
        <CourseChips
          targetLevel={manifest.targetLevel}
          moduleCount={manifest.modules.length}
          timeBudgetHours={manifest.timeBudgetHours}
          language={manifest.language}
        />
        <h1 className="text-balance text-[28px] font-bold tracking-tight" title={manifest.title}>
          {manifest.title}
        </h1>
        {manifest.learningObjectives.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-[14px] text-muted">
            {manifest.learningObjectives.slice(0, 4).map((o) => (
              <li key={o} className="flex gap-2">
                <span className="text-accent">·</span>
                {o}
              </li>
            ))}
          </ul>
        )}
      </header>

      <ResumeButton courseId={courseId} />
      <ModuleList courseId={courseId} modules={manifest.modules} />

      {manifest.cumulative.length > 0 && <CumulativeQuizList courseId={courseId} quizzes={manifest.cumulative} />}

      <Prerequisites items={manifest.prerequisites} />

      <div className="mt-6 text-center">
        <Link href={`/review/${courseId}`} className="text-[13px] text-muted underline underline-offset-4 hover:text-accent">
          Review cards for this course
        </Link>
      </div>
    </div>
  );
}
