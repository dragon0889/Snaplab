import { isWireFree } from "@/lib/lesson-steps";
import type { LessonConfig } from "./curriculum";
import { lessonTabOf, type LessonTab } from "./kits";

/** The tab a lesson is listed under. */
export const tabOfLesson = (lesson: Pick<LessonConfig, "kit" | "hardwarePorts">): LessonTab => lessonTabOf(lesson.kit, isWireFree(lesson));

/**
 * Gives every tab its own numbering, 1, 2, 3... in the order the list shows them (by level, then by the old number). Ids stay as they are, so saved
 * progress and links keep working. Lessons of a kit that is still hidden go last, so turning the kit on never leaves a gap.
 */
export function renumberByTab(lessons: LessonConfig[]): LessonConfig[] {
  const byTab = new Map<LessonTab, LessonConfig[]>();
  for (const lesson of lessons) {
    const tab = tabOfLesson(lesson);
    byTab.set(tab, [...(byTab.get(tab) ?? []), lesson]);
  }
  const numbered = new Map<string, LessonConfig>();
  for (const list of byTab.values()) {
    const rank = (l: LessonConfig) => (l.kit === "yahboom-superkit" ? 1 : 0);
    [...list]
      .sort((a, b) => rank(a) - rank(b) || a.level - b.level || a.lessonNumber - b.lessonNumber)
      .forEach((lesson, i) => {
        const n = i + 1;
        // The tutor prompts name their own lesson ("... hướng dẫn Bài 16: ..."), so keep that in step with the new number.
        const prompt = lesson.aiTutor.socraticSystemPrompt.replace(new RegExp(`Bài ${lesson.lessonNumber}(?=:)`), `Bài ${n}`);
        numbered.set(lesson.id, { ...lesson, lessonNumber: n, aiTutor: { ...lesson.aiTutor, socraticSystemPrompt: prompt } });
      });
  }
  return lessons.map((lesson) => numbered.get(lesson.id) ?? lesson);
}

/** The lesson after `current` in the same tab (the "Bài tiếp" button); null at the end of the tab. */
export function nextLessonInTab(lessons: readonly LessonConfig[], current: LessonConfig, enabled: readonly string[]): LessonConfig | null {
  const tab = tabOfLesson(current);
  const sameTab = lessons
    .filter((l) => enabled.includes(l.kit) && tabOfLesson(l) === tab)
    .sort((a, b) => a.lessonNumber - b.lessonNumber);
  const index = sameTab.findIndex((l) => l.id === current.id);
  return index === -1 ? null : (sameTab[index + 1] ?? null);
}
