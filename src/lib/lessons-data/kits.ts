/**
 * Hardware kits a lesson can be built for, and which of them the site shows.
 *
 * The Super Kit (Yahboom Building:bit + Super:bit board) is behind the build-time flag
 * `NEXT_PUBLIC_ENABLE_SUPERKIT=1`: while it is off, nothing about the kit reaches a student (list, filter, lesson page).
 * Everything here is pure so the rules can be tested without a browser; the flag is read in one place only.
 */

export type KitId = "snaplab" | "wom-sensor" | "yahboom-superkit" | "microbit-course" | "microbit-projects";

export const DEFAULT_KIT: KitId = "snaplab";

export const KIT_LABEL: Record<KitId, string> = {
  snaplab: "SnapLab",
  "wom-sensor": "Microbit và mô hình nâng cao",
  "yahboom-superkit": "Super Kit",
  "microbit-course": "Hướng dẫn cơ bản",
  "microbit-projects": "Dự án MakeCode",
};

const ALL_KITS: readonly KitId[] = ["snaplab", "wom-sensor", "microbit-course", "microbit-projects", "yahboom-superkit"];

/**
 * Reads the build-time flag. The literal `process.env.NEXT_PUBLIC_...` is required: Next.js only replaces
 * that exact expression in the bundle, so it must not be wrapped in a lookup by name.
 */
export function isSuperkitEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_SUPERKIT === "1";
}

/** The kits students may see, in display order. Only the Super Kit is behind a flag. */
export function enabledKits(superkit: boolean = isSuperkitEnabled()): KitId[] {
  return ALL_KITS.filter((kit) => kit !== "yahboom-superkit" || superkit);
}

interface HasKit {
  kit: KitId;
}

export function isKitVisible(kit: KitId, enabled: readonly KitId[]): boolean {
  return enabled.includes(kit);
}

/** Lessons a student may see, optionally narrowed to one kit. A hidden kit never leaks through the filter. */
export function visibleLessons<T extends HasKit>(lessons: readonly T[], enabled: readonly KitId[], filter: KitId | null = null): T[] {
  return lessons.filter((lesson) => isKitVisible(lesson.kit, enabled) && (filter === null || lesson.kit === filter));
}

/** The lesson after `current` in the same kit (the "Bài tiếp" button); null at the end of the kit. */
export function nextLessonInKit<T extends HasKit & { id: string }>(lessons: readonly T[], current: T, enabled: readonly KitId[]): T | null {
  const sameKit = visibleLessons(lessons, enabled, current.kit);
  const index = sameKit.findIndex((lesson) => lesson.id === current.id);
  return index === -1 ? null : (sameKit[index + 1] ?? null);
}

/**
 * The tabs of the lesson list. They group by the board a student needs:
 * "microbit" = nothing to plug in, "superbit" / "wom-sensor" = extra parts on that board.
 */
export type LessonTab = "microbit" | "superbit" | "wom-sensor" | "microbit-course";

export const LESSON_TABS: readonly { id: LessonTab; label: string }[] = [
  { id: "microbit-course", label: "Hướng dẫn cơ bản" },
  { id: "superbit", label: "Microbit và mô hình cơ bản" },
  { id: "wom-sensor", label: "Microbit và mô hình nâng cao" },
  { id: "microbit", label: "Các dự án với microbit" },
];

/** The one tab a lesson belongs to. `wireFree` = every part is already on the board. */
export function lessonTabOf(kit: KitId, wireFree: boolean): LessonTab {
  if (kit === "wom-sensor") return "wom-sensor";
  // The microbit.org-based course needs nothing but the board, but it keeps its own tab.
  if (kit === "microbit-course") return "microbit-course";
  // The MakeCode projects clip parts straight onto the board's edge, but they belong with the other projects.
  if (kit === "microbit-projects") return "microbit";
  return wireFree ? "microbit" : "superbit";
}

/** Reads the `?kit=` query value. Unknown values mean "all lessons" (null). */
export function parseLessonTab(value: string | string[] | null | undefined): LessonTab | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return LESSON_TABS.find((tab) => tab.id === raw)?.id ?? null;
}

/** The tab shown when the address names none: the basic guide. */
export const DEFAULT_TAB: LessonTab = LESSON_TABS[0].id;

export interface LessonTabOption {
  tab: LessonTab;
  label: string;
  href: string;
  active: boolean;
}

/** The chips above the lesson list; there is no "all lessons" chip, one tab is always open. */
export function lessonTabOptions(active: LessonTab | null): LessonTabOption[] {
  const open = active ?? DEFAULT_TAB;
  return LESSON_TABS.map(({ id, label }) => ({ tab: id, label, href: `/lessons?kit=${id}`, active: open === id }));
}
