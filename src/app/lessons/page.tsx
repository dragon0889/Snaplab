import type { Metadata } from "next";
import Link from "next/link";
import { Box, Clock, FlaskConical } from "lucide-react";
import { RememberList } from "@/components/interactive/BackToList";
import { CompletionBadge } from "@/components/interactive/ProgressCard";
import { SNAPLAB_CURRICULUM, type LessonConfig } from "@/lib/lessons-data/curriculum";
import { isWireFree } from "@/lib/lesson-steps";
import { DEFAULT_KIT, KIT_LABEL, enabledKits, lessonTabOf, lessonTabOptions, parseLessonTab, visibleLessons } from "@/lib/lessons-data/kits";

export const metadata: Metadata = {
  title: "Bài học · SnapLab",
  description: "Danh sách bài học STEAM tương tác cùng mạch điện thật",
};

const LEVELS = [1, 2, 3, 4, 5] as const;
/** One section per tab, in tab order: no wiring first, then one per expansion board. */
const GROUPS = [
  { id: "microbit", title: "micro:bit", note: "Dùng đèn, nút, cảm biến và còi có sẵn trên mạch. Không cần nối dây." },
  { id: "superbit", title: "Super:bit", note: "Nối thêm cảm biến, servo hoặc động cơ vào mạch mở rộng Super:bit." },
  { id: "wom-sensor", title: "World of Module", note: "Cắm thêm các mô-đun của bộ World of Module." },
  { id: "microbit-course", title: "Giáo trình micro:bit", note: "Chuỗi bài từ cơ bản đến nâng cao, chỉ cần một mạch micro:bit. Dựa trên giáo án của Micro:bit Educational Foundation." },
] as const;

const LEVEL_COLOR: Record<(typeof LEVELS)[number], string> = {
  1: "bg-mint/25",
  2: "bg-sky/20",
  3: "bg-sun/30",
  4: "bg-grape/30",
  5: "bg-coral/25",
};

function LessonCard({ lesson }: { lesson: LessonConfig }) {
  return (
    <li>
      <Link
        href={`/lessons/${lesson.id}`}
        className="flex h-full flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md focus-visible:outline-2 focus-visible:outline-sky"
      >
        <span className="flex items-center gap-2 text-sm font-extrabold text-ink/60">
          <span className="grid h-8 w-8 place-items-center rounded-2xl bg-sun text-ink">{lesson.lessonNumber}</span>
          Bài {lesson.lessonNumber}
          {lesson.kit !== DEFAULT_KIT && (
            <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-extrabold text-ink/70">{KIT_LABEL[lesson.kit]}</span>
          )}
          {lesson.draft && <span className="rounded-full border border-line px-2 py-0.5 text-xs font-bold text-ink-soft">Sắp có</span>}
          <CompletionBadge lessonId={lesson.id} />
        </span>
        <h3 className="text-lg font-extrabold leading-snug">{lesson.titleVi}</h3>
        <p className="text-sm text-ink/75">{lesson.subtitleVi}</p>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {lesson.steamConceptsVi.map((c) => (
            <li key={c} className="rounded-2xl bg-ink/5 px-2 py-0.5 text-xs font-bold text-ink/70">
              {c}
            </li>
          ))}
        </ul>
        <span className="mt-auto flex items-center gap-3 pt-2 text-xs font-bold text-ink/60">
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden /> {lesson.estimatedMinutes} phút</span>
          {lesson.requiresLegoAssembly && (
            <span className="flex items-center gap-1"><Box className="h-3.5 w-3.5" aria-hidden /> Khối lắp ghép · {lesson.legoStepCount} bước</span>
          )}
        </span>
      </Link>
    </li>
  );
}

export default async function LessonsPage({ searchParams }: { searchParams: Promise<{ kit?: string | string[] }> }) {
  const enabled = enabledKits();
  const activeTab = parseLessonTab((await searchParams).kit);
  const lessons = visibleLessons(SNAPLAB_CURRICULUM, enabled);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <RememberList href={activeTab ? `/lessons?kit=${activeTab}` : "/lessons"} />
      <header className="mb-6 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sun shadow-[0_3px_0_#d9a416]">
          <FlaskConical className="h-7 w-7" aria-hidden />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">SnapLab</h1>
          <p className="text-ink/70">Chọn một bài để bắt đầu khám phá nhé!</p>
        </div>
      </header>

      <nav aria-label="Chọn nhóm bài học" className="mb-6 flex flex-wrap gap-2">
        {lessonTabOptions(activeTab).map((option) => (
          <Link
            key={option.tab ?? "all"}
            href={option.href}
            aria-current={option.active ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-extrabold transition focus-visible:outline-2 focus-visible:outline-sky ${
              option.active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink"
            }`}
          >
            {option.label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-12">
        {GROUPS.filter((group) => activeTab === null || group.id === activeTab).map((group) => {
          const groupLessons = lessons.filter((l) => lessonTabOf(l.kit, isWireFree(l)) === group.id);
          if (groupLessons.length === 0) return null;
          return (
            <section key={group.id} aria-labelledby={`group-${group.id}`} className="flex flex-col gap-6">
              <div>
                <h2 id={`group-${group.id}`} className="text-2xl font-extrabold tracking-tight">{group.title}</h2>
                <p className="text-ink/70">{group.note}</p>
              </div>
              {LEVELS.map((level) => {
                const levelLessons = groupLessons.filter((l) => l.level === level);
                if (levelLessons.length === 0) return null;
                return (
                  <div key={level}>
                    <h3 className={`mb-3 inline-block rounded-2xl px-4 py-2 text-lg font-extrabold ${LEVEL_COLOR[level]}`}>
                      {levelLessons[0].levelTitleVi}
                    </h3>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {levelLessons.map((l) => (
                        <LessonCard key={l.id} lesson={l} />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>

      <footer className="mt-10 border-t border-line pt-4 text-sm text-ink-soft">
        <Link href="/giay-phep" className="font-bold underline-offset-2 hover:underline">
          Giấy phép &amp; ghi công
        </Link>
      </footer>
    </div>
  );
}
