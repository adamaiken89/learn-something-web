import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LessonShell } from "@/components/LessonShell";
import { getManifest, getLesson } from "@/lib/content/server";

interface Props {
  params: Promise<{ courseId: string; moduleSlug: string }>;
}

export async function generateStaticParams() {
  // lessons are also discoverable via the course page; generating all upfront
  // would need the pipeline output — iterate manifests at build time
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId, moduleSlug } = await params;
  const lesson = await getLesson(courseId, moduleSlug);
  if (!lesson) return {};
  return { title: lesson.title, description: lesson.description ?? undefined };
}

export default async function LessonPage({ params }: Props) {
  const { courseId, moduleSlug } = await params;
  const [manifest, lesson] = await Promise.all([getManifest(courseId), getLesson(courseId, moduleSlug)]);
  if (!manifest || !lesson) notFound();

  const idx = manifest.modules.findIndex((m) => m.slug === moduleSlug);
  const prev = idx > 0 ? manifest.modules[idx - 1] : null;
  const next = idx < manifest.modules.length - 1 ? manifest.modules[idx + 1] : null;

  return (
    <LessonShell
      lesson={lesson}
      courseId={courseId}
      courseTitle={manifest.title}
      moduleSlug={moduleSlug}
      moduleIndex={idx}
      moduleCount={manifest.modules.length}
      modules={manifest.modules}
      prev={prev ? { slug: prev.slug, name: prev.name } : null}
      next={next ? { slug: next.slug, name: next.name } : null}
      hasQuiz={manifest.modules[idx]?.hasQuiz ?? false}
      hasCloze={manifest.modules[idx]?.hasCloze ?? false}
    />
  );
}
