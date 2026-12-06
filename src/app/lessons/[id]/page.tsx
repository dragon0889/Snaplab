import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonWorkspace } from "@/components/shell/lesson-workspace";
import { getLessonById, SNAPLAB_CURRICULUM, type LessonConfig } from "@/lib/lessons-data/curriculum";
import { enabledKits, isKitVisible, visibleLessons } from "@/lib/lessons-data/kits";

type Params = { id: string };

/** A lesson of a kit that is switched off behaves as if it did not exist. */
function findVisibleLesson(id: string): LessonConfig | undefined {
  const lesson = getLessonById(id);
  return lesson && isKitVisible(lesson.kit, enabledKits()) ? lesson : undefined;
}

export function generateStaticParams(): Params[] {
  return visibleLessons(SNAPLAB_CURRICULUM, enabledKits()).map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const lesson = findVisibleLesson((await params).id);
  return { title: lesson ? `${lesson.titleVi} · SnapLab` : "Không tìm thấy bài học · SnapLab" };
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const lesson = findVisibleLesson((await params).id);
  if (!lesson) notFound();
  // key: switching lessons remounts the workspace, so no state leaks between lessons.
  return <LessonWorkspace key={lesson.id} lesson={lesson} />;
}
