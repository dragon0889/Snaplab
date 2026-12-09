"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { manualUrl, parseManual, type Manual } from "@/lib/assembly/manual";

/** How long each frame of a step stays before the next one (loose parts → being fitted → fitted). */
const FRAME_MS = 1600;

interface Props {
  /** Folder under public/manuals, e.g. "pretty-car". */
  model: string;
  initialStep?: number;
  onStepChange?: (step: number) => void;
}

function useManual(model: string) {
  const [manual, setManual] = useState<Manual | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(manualUrl(model))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json: unknown) => alive && setManual(parseManual(json)))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [model]);
  return { manual, error };
}

/** The maker's building manual, one step at a time: the step's frames play in order, then the student moves on. */
export function ManualSteps({ model, initialStep = 1, onStepChange }: Props) {
  const { manual, error } = useManual(model);
  const [step, setStepState] = useState(Math.max(1, initialStep));
  const [frame, setFrame] = useState(0);
  const [playKey, setPlayKey] = useState(0);
  const count = manual?.stepCount ?? 1;
  const info = manual?.steps[Math.min(step, count) - 1];
  const frames = info?.panels.length ?? 0;

  const setStep = (next: number) => {
    const clamped = Math.min(count, Math.max(1, next));
    setStepState(clamped);
    setFrame(0);
    setPlayKey((k) => k + 1);
    onStepChange?.(clamped);
  };

  // Play the frames of the step once, stopping on the fitted one.
  useEffect(() => {
    if (frames <= 1) return;
    let current = 0;
    const id = window.setInterval(() => {
      current += 1;
      setFrame(current);
      if (current >= frames - 1) window.clearInterval(id);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [playKey, frames]);

  // Fetch the next step's pictures early so that "Tiếp" shows them at once.
  useEffect(() => {
    const next = manual?.steps[step];
    if (!next) return;
    for (const src of next.panels) {
      const img = new Image();
      img.src = src;
    }
  }, [manual, step]);

  if (error) return <p role="alert" className="rounded-2xl bg-coral/20 p-4 font-bold">Chưa tải được sách hướng dẫn. Con thử tải lại trang nhé!</p>;
  if (!manual || !info) return <p className="p-6 text-center font-bold text-ink-soft">Đang tải sách hướng dẫn…</p>;

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-2xl bg-white">
        <AnimatePresence initial={false}>
          <motion.img
            key={info.panels[frame]}
            src={info.panels[frame]}
            alt={`Bước ${step}, hình ${frame + 1}/${frames}: ${info.textVi}`}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 h-full w-full object-contain p-2"
            draggable={false}
          />
        </AnimatePresence>
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-ink/5 px-2 py-1.5">
          {info.panels.map((src, i) => (
            <button
              key={src}
              onClick={() => setFrame(i)}
              aria-label={`Hình ${i + 1}`}
              aria-current={frame === i}
              className={cn("h-2.5 cursor-pointer rounded-full transition-all", frame === i ? "w-6 bg-sky" : "w-2.5 bg-ink/25 hover:bg-ink/40")}
            />
          ))}
        </div>
        <p className="pointer-events-none absolute right-3 top-2 text-[10px] font-bold text-ink/40">Hình: sách hướng dẫn {manual.source || "Yahboom"}</p>
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 350, damping: 28 }}
        className="rounded-2xl bg-sun/20 p-3"
        aria-live="polite"
      >
        <p className="font-extrabold">
          Bước {step}/{count}
        </p>
        <p className="text-sm text-ink/80">{info.textVi}</p>
        {info.partsImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={info.partsImage} alt="Chi tiết cần dùng ở bước này" className="mt-2 h-12 max-w-full rounded-xl object-contain object-left" />
        )}
        {info.parts.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Chi tiết cần dùng">
            {info.parts.map((p) => (
              <li key={p.image} className="flex items-center gap-1.5 rounded-xl bg-white/80 py-1 pl-1 pr-2" title={p.nameVi}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" className="h-9 w-9 object-contain" />
                <span className="text-xs font-extrabold">×{p.qty}</span>
                <span className="hidden max-w-[9rem] truncate text-xs text-ink/70 md:inline">{p.nameVi}</span>
              </li>
            ))}
          </ul>
        )}
      </motion.div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => setStep(step - 1)} disabled={step === 1} aria-label="Bước trước">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="flex flex-1 gap-1" role="group" aria-label="Các bước lắp">
          {manual.steps.map((s) => (
            <button
              key={s.step}
              onClick={() => setStep(s.step)}
              aria-label={`Bước ${s.step}`}
              aria-current={step === s.step}
              className={cn(
                "h-3 flex-1 cursor-pointer rounded-full transition-colors",
                s.step === step ? "bg-sky" : s.step < step ? "bg-mint" : "bg-ink/10 hover:bg-ink/20",
              )}
            />
          ))}
        </div>
        <Button variant="outline" size="icon" onClick={() => setStep(step)} aria-label="Xem lại bước này">
          <RotateCcw className="h-5 w-5" />
        </Button>
        <Button size="icon" onClick={() => setStep(step + 1)} disabled={step === count} aria-label="Bước tiếp theo">
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
