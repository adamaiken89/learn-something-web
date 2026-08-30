import { ClozeRunner } from "@/components/ClozeRunner";

export default async function ClozePage({
  params,
}: {
  params: Promise<{ courseId: string; moduleSlug: string }>;
}) {
  const { courseId, moduleSlug } = await params;
  return (
    <div className="pt-6">
      <ClozeRunner courseId={courseId} moduleSlug={moduleSlug} />
    </div>
  );
}
