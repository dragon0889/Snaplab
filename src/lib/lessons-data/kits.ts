/**
 * Hardware kits a lesson can be built for, and which of them the site shows.
 *
 * The Super Kit (Yahboom Building:bit + Super:bit board) is behind the build-time flag
 * `NEXT_PUBLIC_ENABLE_SUPERKIT=1`: while it is off, nothing about the kit reaches a student (list, filter, lesson page).
 * Everything here is pure so the rules can be tested without a browser; the flag is read in one place only.
 */

export type KitId = "snaplab" | "wom-sensor" | "yahboom-superkit";

export const DEFAULT_KIT: KitId = "snaplab";

export const KIT_LABEL: Record<KitId, string> = {
  snaplab: "SnapLab",
  "wom-sensor": "World of Module",
  "yahboom-superkit": "Super Kit",
};

const ALL_KITS: readonly KitId[] = ["snaplab", "wom-sensor", "yahboom-superkit"];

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

/** Reads the `?kit=` query value. Unknown values and kits that are switched off mean "no filter" (null). */
export function parseKitFilter(value: string | string[] | null | undefined, enabled: readonly KitId[]): KitId | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return enabled.find((kit) => kit === raw) ?? null;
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

export interface KitFilterOption {
  /** null = "all kits". */
  kit: KitId | null;
  label: string;
  href: string;
  active: boolean;
}

/**
 * The chips above the lesson list. With a single kit there is nothing to filter, so no chips at all
 * (a student on a site without the Super Kit never sees the word).
 */
export function kitFilterOptions(enabled: readonly KitId[], active: KitId | null): KitFilterOption[] {
  if (enabled.length < 2) return [];
  return [
    { kit: null, label: "Tất cả", href: "/lessons", active: active === null },
    ...enabled.map((kit) => ({ kit, label: KIT_LABEL[kit], href: `/lessons?kit=${kit}`, active: active === kit })),
  ];
}
