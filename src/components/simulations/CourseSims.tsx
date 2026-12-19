"use client";

import { blocks as B, demoProgram, type BlockNode } from "@/lib/blockly/interpreter";
import { CourseSim, type CourseSimProps, type CourseSpec, type JudgeState } from "./CourseSim";

/**
 * Simulations of the micro:bit course that need nothing beyond the generic `CourseSim`: each lesson only says which
 * controls it offers and how its progress is judged. The lesson texts are in lessons-data/microbit-course*.ts.
 */

const { b } = B;
const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
const forever = (...nodes: BlockNode[]) => b("snaplab_forever", {}, { DO: { block: chain(...nodes) } });
const icon = (name: string) => b("snaplab_show_icon", { ICON: name });
const wait = (ms: number) => b("snaplab_wait_ms", { MS: ms });
const onButton = (btn: string, ...nodes: BlockNode[]) => b("snaplab_on_button_pressed", { BTN: btn }, { DO: { block: chain(...nodes) } });

const nums = (s: JudgeState) => s.displayLog.filter((e) => e.kind === "number").map((e) => Number(e.value));
const icons = (s: JudgeState) => s.displayLog.filter((e) => e.kind === "icon").map((e) => String(e.value));
/** The longest word the program spelled: letters that followed each other without a pause (the board shows one letter at a time). */
const longestWord = (s: JudgeState) => {
  let best = 0;
  let run = 0;
  let lastT = -Infinity;
  for (const e of s.displayLog) {
    if (e.kind !== 'text') { run = 0; continue; }
    run = e.t - lastT <= 700 ? run + 1 : 1;
    lastT = e.t;
    best = Math.max(best, run);
  }
  return best;
};
const shown = (s: JudgeState) => (s.display.kind === "number" ? Number(s.display.value) : null);
const isIcon = (s: JudgeState, name: string) => s.display.kind === "icon" && s.display.value === name;
const tokenAt = (tokens: string[], progress: number): Record<string, string> => (progress > 0 ? { event: tokens[progress - 1] } : {});
const st = (s: JudgeState, key: string, fallback = 0) => (typeof s.store[key] === "number" ? (s.store[key] as number) : fallback);

// ---------------------------------------------------------------------------------------------------------------------

const SPEC_01: CourseSpec = {
  demo: demoProgram(b("snaplab_show_text", { TEXT: "SNAP" })),
  note: "Bấm “Chạy chương trình của con”: màn hình sẽ hiện từng chữ cái của tên, mỗi chữ một nhịp.",
  judge: (s) => ({ name_text_len: longestWord(s) }),
};

const SPEC_02: CourseSpec = {
  demo: demoProgram(forever(icon("HEART"), wait(500), icon("HEART_SMALL"), wait(500))),
  tint: "bg-coral/15",
  judge: (s) => {
    const list = icons(s);
    let beats = 0;
    for (let i = 1; i < list.length; i++) if (list[i] === "HEART" && list[i - 1] === "HEART_SMALL") beats++;
    return { heart_beats: beats };
  },
};

const SPEC_03: CourseSpec = {
  demo: demoProgram(onButton("A", icon("HAPPY"))),
  buttons: ["A", "B"],
  tint: "bg-sun/15",
  judge: (s) => ({ emotion_icons: new Set(icons(s)).size }),
};

const SPEC_07: CourseSpec = {
  demo: demoProgram(forever(icon("FISH_1"), wait(400), icon("FISH_2"), wait(400))),
  tint: "bg-sky/20",
  scene: (s) => (
    <p className="text-5xl" aria-hidden>{s.display.kind === "icon" && String(s.display.value).startsWith("FISH") ? "🐟" : "🌊"}</p>
  ),
  judge: (s) => {
    const list = icons(s);
    let swims = 0;
    for (let i = 1; i < list.length; i++) if (list[i].startsWith("FISH_") && list[i - 1].startsWith("FISH_") && list[i] !== list[i - 1]) swims++;
    return { fish_swims: swims };
  },
};

const TRASH_TOKENS = ["TRASH_5_COUNTED", "TRASH_RESET"];
const SPEC_08: CourseSpec = {
  demo: demoProgram(onButton("A", b("snaplab_memory_add", {}, { VALUE: num(1) }), b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_memory_get") } }))),
  buttons: ["A", "B"],
  tint: "bg-mint/15",
  scene: (s) => <p className="text-3xl font-extrabold">🗑️ Đã bấm A: {s.presses.A} lần</p>,
  judge: (s) => {
    const { A, B: pb } = s.presses;
    let count = st(s, "count");
    if (A > st(s, "lastA")) { count += A - st(s, "lastA"); s.store.lastA = A; }
    if (pb > st(s, "lastB")) { count = 0; s.store.lastB = pb; if (st(s, "p") >= 1) s.store.reset = 1; }
    s.store.count = count;
    const value = shown(s);
    let p = st(s, "p");
    if (p === 0 && count === 5 && value === 5) p = 1;
    if (p === 1 && st(s, "reset") === 1 && count === 0 && value === 0) p = 2;
    s.store.p = p;
    return { count, ...tokenAt(TRASH_TOKENS, p) };
  },
};

const SKY_TOKENS = ["ART_SUN", "ART_MOON", "ART_BACK"];
const SPEC_09: CourseSpec = {
  demo: demoProgram(chain(icon("SUN"), b("snaplab_wait_seconds", { SEC: 1 }), icon("MOON"))),
  tint: "bg-sun/15",
  judge: (s) => {
    let p = 0;
    let at = 0;
    for (const e of s.displayLog) {
      if (e.kind !== "icon") continue;
      if (p === 0 && e.value === "SUN") { p = 1; at = e.t; }
      else if (p === 1 && e.value === "MOON" && e.t - at >= 800) { p = 2; at = e.t; }
      else if (p === 2 && e.value === "SUN" && e.t - at >= 800) { p = 3; at = e.t; }
    }
    return { sky_steps: p, ...tokenAt(SKY_TOKENS, p) };
  },
};

const PRODUCTS = new Set<number>();
for (let x = 2; x <= 9; x++) for (let y = 2; y <= 9; y++) PRODUCTS.add(x * y);
const SPEC_13: CourseSpec = {
  demo: demoProgram(onButton("A", b("snaplab_show_number", {}, { VALUE: num(12) }))),
  buttons: ["A"],
  tint: "bg-grape/10",
  judge: (s) => {
    const values = nums(s);
    return { times_table_products: values.some((v) => !PRODUCTS.has(v)) ? 0 : new Set(values).size };
  },
};

const SPEC_15: CourseSpec = {
  demo: demoProgram(onButton("A", b("snaplab_play_tone_hz", {}, { FREQ: num(262) }), wait(300), b("snaplab_play_tone_hz", {}, { FREQ: num(330) }))),
  buttons: ["A"],
  tint: "bg-grape/10",
  judge: (s) => {
    let notes = st(s, "notes");
    if (s.toneHz !== null && s.toneHz !== st(s, "lastTone", -1)) { notes += 1; s.store.lastTone = s.toneHz; }
    s.store.notes = notes;
    return { melody_notes: notes };
  },
};

const ASSIST_TOKENS = ["ASSIST_TEMP_OK", "ASSIST_LIGHT_OK"];
const SPEC_17: CourseSpec = {
  demo: demoProgram(onButton("A", b("snaplab_show_number", {}, { VALUE: { block: b("snaplab_read_temp") } }))),
  buttons: ["A", "B"],
  sliders: [
    { key: "temp", label: "Nhiệt độ ngoài trời", unit: "°C", min: 0, max: 50, init: 28 },
    { key: "light", label: "Độ sáng trong phòng", min: 0, max: 1023, init: 500 },
  ],
  judge: (s) => {
    const { A, B: pb } = s.presses;
    if (A > st(s, "lastA")) { s.store.lastA = A; s.store.ask = 1; }
    if (pb > st(s, "lastB")) { s.store.lastB = pb; s.store.ask = 2; }
    const value = shown(s);
    let p = st(s, "p");
    if (p === 0 && st(s, "ask") === 1 && value !== null && Math.abs(value - s.values.temp) <= 1) p = 1;
    if (p === 1 && st(s, "ask") === 2 && value !== null && Math.abs(value - s.values.light) <= 15) p = 2;
    s.store.p = p;
    return { ...tokenAt(ASSIST_TOKENS, p) };
  },
};

const SPEC_18: CourseSpec = {
  demo: demoProgram(forever(b("snaplab_wait_seconds", { SEC: 3 }), b("snaplab_play_beep"), icon("SAD"))),
  buttons: ["A"],
  tint: "bg-mint/15",
  judge: (s) => {
    let spaced = st(s, "spaced");
    if (s.beepCount > st(s, "beeps")) {
      const gap = s.elapsedMs - st(s, "lastAt", -1e9);
      if (st(s, "beeps") === 0 || gap >= 2000) spaced += 1;
      s.store.lastAt = s.elapsedMs;
      s.store.beeps = s.beepCount;
    }
    s.store.spaced = spaced;
    return { spaced_beeps: spaced };
  },
};

const FLASH_TOKENS = ["NIGHT_FLASHING", "DAY_QUIET"];
const SPEC_19: CourseSpec = {
  demo: demoProgram(forever(icon("LAMP"), wait(400), icon("BLANK"), wait(400))),
  sliders: [{ key: "light", label: "Ánh sáng ngoài đường", min: 0, max: 1023, init: 800, presets: [{ label: "Trời tối", value: 30 }, { label: "Trời sáng", value: 850 }] }],
  tint: "bg-grape/10",
  judge: (s) => {
    const on = s.display.kind === "icon" && s.display.value !== "BLANK";
    const dark = s.values.light < 150;
    let toggles = st(s, "toggles");
    if (dark && st(s, "seen") === 1 && on !== (st(s, "lastOn") === 1)) toggles += 1;
    s.store.seen = 1;
    s.store.lastOn = on ? 1 : 0;
    s.store.toggles = toggles;
    let p = st(s, "p");
    if (p === 0 && Math.floor(toggles / 2) >= 4) p = 1;
    if (p === 1) {
      if (s.values.light >= 500 && !on) {
        if (st(s, "quietSince", -1) < 0) s.store.quietSince = s.elapsedMs;
        if (s.elapsedMs - st(s, "quietSince") >= 1500) p = 2;
      } else s.store.quietSince = -1;
    }
    s.store.p = p;
    return { flashes: Math.floor(toggles / 2), ...tokenAt(FLASH_TOKENS, p) };
  },
};

const SPEC_20: CourseSpec = {
  demo: demoProgram(onButton("A", b("snaplab_memory_add", {}, { VALUE: num(1) }))),
  buttons: ["A", "B"],
  tint: "bg-mint/15",
  scene: (s) => <p className="text-3xl font-extrabold">🦌 Đã ghi: {s.presses.A} con</p>,
  judge: (s) => {
    const { A, B: pb } = s.presses;
    if (pb > st(s, "lastB")) { s.store.lastB = pb; s.store.expect = A; s.store.pending = 1; }
    let ok = st(s, "ok");
    if (st(s, "pending") === 1 && st(s, "expect") >= 3 && shown(s) === st(s, "expect")) { ok = 1; s.store.pending = 0; }
    s.store.ok = ok;
    return { species_total_ok: ok };
  },
};

const SPEC_21: CourseSpec = {
  demo: demoProgram(forever(icon("LAMP"), wait(500), icon("BLANK"), wait(500))),
  tint: "bg-sky/20",
  judge: (s) => {
    const log = s.displayLog.filter((e) => e.kind === "icon");
    let blinks = 0;
    for (let i = 1; i < log.length; i++) {
      const gap = log[i].t - log[i - 1].t;
      if ((log[i].value === "BLANK") !== (log[i - 1].value === "BLANK") && gap >= 300 && gap <= 1000) blinks++;
    }
    return { net_blinks: blinks };
  },
};

const GESTURES = [
  { label: "Đứng yên", emoji: "🧍", model: "STILL" },
  { label: "Vẫy tay", emoji: "👋", model: "WAVE" },
  { label: "Lắc mạnh", emoji: "🤸", model: "SHAKE" },
] as const;
const SPEC_23: CourseSpec = {
  demo: demoProgram(forever(b("controls_if", {}, { IF0: { block: b("snaplab_ml_label_is", { LABEL: "SHAKE" }) }, DO0: { block: icon("HAPPY") } }), wait(200))),
  choices: GESTURES.map((g) => ({ label: g.label, emoji: g.emoji, set: {} })),
  inputs: (s) => ({ mlLabel: s.choice >= 0 ? GESTURES[s.choice].model : "STILL" }),
  note: "Chọn một cử chỉ để cho mô hình AI “nhìn thấy”, rồi xem micro:bit phản ứng.",
  tint: "bg-grape/10",
  judge: (s) => {
    if (s.choice !== st(s, "lastChoice", -2)) { s.store.lastChoice = s.choice; s.store.at = s.elapsedMs; }
    if (s.choice >= 0 && s.elapsedMs - st(s, "at") >= 800 && s.display.kind === "icon") s.store[`g${s.choice}`] = String(s.display.value);
    const seen = [0, 1, 2].map((i) => s.store[`g${i}`]).filter((v) => typeof v === "string");
    return { ml_icons: new Set(seen).size };
  },
};

const SPEC_25: CourseSpec = {
  demo: demoProgram(b("controls_repeat_ext", {}, { TIMES: num(3), DO: { block: chain(icon("HEART"), wait(400), icon("BLANK"), wait(400)) } })),
  tint: "bg-grape/10",
  scene: () => (
    <ol className="flex w-full max-w-sm flex-col items-center gap-1 text-center text-sm font-extrabold" aria-label="Lưu đồ cần làm theo">
      <li className="rounded-full bg-ink px-4 py-1 text-white">Bắt đầu</li>
      <li aria-hidden>↓</li>
      <li className="w-full rounded-2xl border-2 border-ink bg-white p-2">Lặp lại 3 lần:<br />hiện ♥ → chờ → tắt → chờ</li>
      <li aria-hidden>↓</li>
      <li className="rounded-2xl border-2 border-ink bg-white px-4 py-1">Hiện dấu ✓</li>
      <li aria-hidden>↓</li>
      <li className="rounded-full bg-ink px-4 py-1 text-white">Kết thúc</li>
    </ol>
  ),
  judge: (s) => {
    const list = icons(s);
    const hearts = list.filter((v) => v === "HEART").length;
    return { hearts, flowchart_ok: hearts === 3 && list[list.length - 1] === "CHECK" ? 1 : 0 };
  },
};

const PY_OPTIONS = ["display.show(text)", "sleep(text)", "import music"];
const SPEC_26: CourseSpec = {
  demo: demoProgram(b("snaplab_show_text", { TEXT: "SNAP" })),
  choices: PY_OPTIONS.map((label) => ({ label, set: {} })),
  note: "Sau khi chạy, mở “Xem code MicroPython” ở bước Lập trình, rồi chọn dòng lệnh làm chữ hiện lên màn hình.",
  tint: "bg-grape/10",
  judge: (s) => {
    const len = longestWord(s);
    return { text_len: len, quiz: s.choice, python_badge_ok: len >= 3 && s.choice === 0 ? 1 : 0 };
  },
};

const SPEC_27: CourseSpec = {
  demo: demoProgram(forever(icon("SUN"), wait(700), icon("MOON"), wait(700), icon("HEART"), wait(700))),
  tint: "bg-mint/15",
  judge: (s) => {
    const log = s.displayLog.filter((e) => e.kind === "icon");
    let minGap = Infinity;
    for (let i = 1; i < log.length; i++) minGap = Math.min(minGap, log[i].t - log[i - 1].t);
    return { relax_pattern: log.length >= 6 && new Set(log.map((e) => e.value)).size >= 3 && minGap >= 450 ? 1 : 0 };
  },
};

const WATER_TOKENS = ["WATER_REMINDER", "WATER_CONFIRMED"];
const SPEC_30: CourseSpec = {
  demo: demoProgram(forever(b("snaplab_wait_seconds", { SEC: 4 }), b("snaplab_play_beep"), icon("SAD"))),
  buttons: ["A"],
  tint: "bg-sky/15",
  listenMs: 15000,
  judge: (s) => {
    let p = st(s, "p");
    if (s.beepCount > 0 && icons(s).includes("SAD") && p === 0) { p = 1; s.store.base = s.presses.A; }
    if (p === 1 && s.presses.A > st(s, "base") && isIcon(s, "CHECK")) p = 2;
    s.store.p = p;
    return { ...tokenAt(WATER_TOKENS, p) };
  },
};

const SPEC_32: CourseSpec = {
  demo: demoProgram(forever(b("snaplab_show_number", {}, { VALUE: num(0) }), b("snaplab_wait_seconds", { SEC: 1 }))),
  sliders: [{ key: "light", label: "Đèn phòng", min: 0, max: 1023, init: 80, presets: [{ label: "Tắt đèn", value: 80 }, { label: "Bật đèn", value: 800 }] }],
  tint: "bg-sun/15",
  scene: (s) => <p className="text-xl font-extrabold">💡 Đèn đã sáng thật: {(st(s, "lit") / 1000).toFixed(1)} giây</p>,
  judge: (s) => {
    const dt = s.elapsedMs - st(s, "lastT", s.elapsedMs);
    s.store.lastT = s.elapsedMs;
    let lit = st(s, "lit");
    if (s.values.light >= 500) lit += Math.min(dt, 500);
    s.store.lit = lit;
    const value = shown(s);
    return { lit_s: Math.round(lit / 100) / 10, energy_ok: lit >= 5000 && value !== null && Math.abs(value - lit / 1000) <= 1.5 ? 1 : 0 };
  },
};

const OCEAN_TOKENS = ["OCEAN_COOL_OK", "OCEAN_WARM_ALERT", "OCEAN_RECOVER"];
const SPEC_33: CourseSpec = {
  demo: demoProgram(forever(icon("HAPPY"), wait(500))),
  sliders: [{ key: "temp", label: "Nhiệt độ nước biển", unit: "°C", min: 15, max: 40, init: 25, presets: [{ label: "Nước mát", value: 25 }, { label: "Nước nóng lên", value: 34 }] }],
  tint: "bg-sky/20",
  judge: (s) => {
    const t = s.values.temp;
    let p = st(s, "p");
    if (p === 0 && t <= 28 && isIcon(s, "HAPPY")) p = 1;
    if (p === 1 && t > 30 && isIcon(s, "CROSS") && s.beepCount >= 1) p = 2;
    if (p === 2 && t <= 28 && isIcon(s, "HAPPY")) p = 3;
    s.store.p = p;
    return { water_c: t, ...tokenAt(OCEAN_TOKENS, p) };
  },
};

const TREE_TOKENS = ["WIND_IGNORED", "CHOP_ALARM"];
const SPEC_34: CourseSpec = {
  demo: demoProgram(b("snaplab_on_shake", {}, { DO: { block: icon("HAPPY") } })),
  shake: true,
  tint: "bg-mint/15",
  note: "Lắc 1 lần là gió nhẹ. Lắc liên tiếp nhiều lần là có người đang chặt cây.",
  judge: (s) => {
    const shakes = s.presses.shake;
    const alarm = isIcon(s, "CROSS") && s.beepCount >= 1;
    let p = st(s, "p");
    if (shakes === 1 && st(s, "windAt", -1) < 0) s.store.windAt = s.elapsedMs;
    if (p === 0 && shakes === 1 && st(s, "windAt") >= 0 && s.elapsedMs - st(s, "windAt") >= 1500 && !alarm) p = 1;
    if (p === 1 && shakes >= 4 && alarm) p = 2;
    s.store.p = p;
    return { shakes, ...tokenAt(TREE_TOKENS, p) };
  },
};

// ---------------------------------------------------------------------------------------------------------------------

const make = (spec: CourseSpec) => {
  const Sim = (props: CourseSimProps) => <CourseSim spec={spec} {...props} />;
  return Sim;
};

export const Course01Sim = make(SPEC_01);
export const Course02Sim = make(SPEC_02);
export const Course03Sim = make(SPEC_03);
export const Course07Sim = make(SPEC_07);
export const Course08Sim = make(SPEC_08);
export const Course09Sim = make(SPEC_09);
export const Course13Sim = make(SPEC_13);
export const Course15Sim = make(SPEC_15);
export const Course17Sim = make(SPEC_17);
export const Course18Sim = make(SPEC_18);
export const Course19Sim = make(SPEC_19);
export const Course20Sim = make(SPEC_20);
export const Course21Sim = make(SPEC_21);
export const Course23Sim = make(SPEC_23);
export const Course25Sim = make(SPEC_25);
export const Course26Sim = make(SPEC_26);
export const Course27Sim = make(SPEC_27);
export const Course30Sim = make(SPEC_30);
export const Course32Sim = make(SPEC_32);
export const Course33Sim = make(SPEC_33);
export const Course34Sim = make(SPEC_34);
