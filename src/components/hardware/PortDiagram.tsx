"use client";

import { motion } from "motion/react";
import { Cable, CheckCircle2 } from "lucide-react";
import {
  EDGE_PORT_REFERENCE,
  SNAPLAB_PORT_REFERENCE,
  WOM_PORT_REFERENCE,
  type EdgePortType,
  type HardwareComponentType,
  type HardwarePortType,
  type PortMapping,
  type WomPortType,
} from "@/lib/lessons-data/curriculum";
import { BOARD_LABEL, type MicrobitBoard } from "@/lib/hardware/boards";
import { isWireFree } from "@/lib/lesson-steps";


type Socket = { port: Exclude<HardwarePortType, "ONBOARD" | "WEBCAM" | "MIC" | EdgePortType>; x: number; y: number; short: string };

/** The sockets the lessons use on the Yahboom Super:bit board, named as printed on it. */
const SOCKETS: Socket[] = [
  { port: "PH2.0-1", x: 30, y: 40, short: "P1·P2" },
  { port: "SERVO-1", x: 250, y: 40, short: "S1" },
  { port: "SERVO-2", x: 250, y: 100, short: "S2" },
  { port: "MOTOR-A", x: 250, y: 160, short: "M1" },
  { port: "MOTOR-B", x: 250, y: 220, short: "M3" },
];

/** The World of Module board: sensor sockets on both sides, servo headers at the bottom corners. */
const womSocket = (port: WomPortType, x: number, y: number): Socket => ({ port, x, y, short: WOM_PORT_REFERENCE[port].short });
const womSockets = (used: ReadonlySet<string>): Socket[] => [
  womSocket("WOM-P0", 30, 40),
  // The light and infrared modules share the P2·P3 socket with the joystick; draw the one the lesson uses.
  womSocket(used.has("WOM-P2P3") ? "WOM-P2P3" : "WOM-P2", 30, 100),
  womSocket("WOM-I2C", 30, 160),
  womSocket("WOM-SERVO-P1", 30, 220),
  womSocket("WOM-P10", 250, 40),
  womSocket("WOM-RGB", 250, 160),
  womSocket("WOM-SERVO-P2", 250, 220),
];

const CABLE_COLOR: Record<PortMapping["cableType"], string> = {
  "PH2.0-4Pin": "#3b9eff",
  "Servo-3Pin": "#ffc83d",
  "Motor-2Pin": "#ff6b6b",
  "Built-in": "#2fd6a0",
  "Browser-Media": "#ff8fd0",
  "Croc-Clip": "#ff8c1a",
};

const CABLE_LABEL: Record<PortMapping["cableType"], string> = {
  "PH2.0-4Pin": "Cáp PH2.0 4 chân",
  "Servo-3Pin": "Cáp servo 3 chân",
  "Motor-2Pin": "Dây động cơ 2 chân",
  "Built-in": "Có sẵn trên mạch",
  "Browser-Media": "Dùng thiết bị của trình duyệt",
  "Croc-Clip": "Dây kẹp cá sấu",
};

const HEART = ["01010", "11111", "11111", "01110", "00100"];

/** A lesson whose parts are all built in: a micro:bit with its LED matrix lit, and a plain "nothing to plug in" message. */
function WireFreeCard({ ports, board }: { ports: PortMapping[]; board: MicrobitBoard }) {
  const usesLeds = ports.some((p) => p.component === "onboard_rgb" || p.component === "onboard_light");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-card border border-go bg-go/10 p-4">
        <CheckCircle2 className="h-8 w-8 shrink-0 text-go" aria-hidden />
        <div>
          <p className="font-display text-xl font-extrabold leading-tight">Không cần nối dây!</p>
          <p className="mt-0.5 text-sm font-medium text-ink-soft">Mọi thứ con cần đã có sẵn trên mạch. Con chỉ cần cắm cáp USB vào máy tính.</p>
        </div>
      </div>

      <svg viewBox="0 0 400 250" className="mx-auto max-h-[220px] w-full rounded-2xl bg-sky/10" role="img" aria-label={`${BOARD_LABEL[board]} với ma trận đèn LED 5 nhân 5 ở giữa và hai nút A, B hai bên`}>
        <rect x="70" y="16" width="260" height="196" rx="20" fill="#1d2b4f" />
        {/* gold edge connector */}
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={92 + i * 19} y="198" width="11" height="14" rx="3" fill="#ffc83d" />
        ))}
        {usesLeds && <rect x="116" y="38" width="168" height="144" rx="16" fill="none" stroke="#2fd6a0" strokeWidth="3" strokeDasharray="6 6" />}
        {HEART.flatMap((row, r) =>
          [...row].map((cell, c) => (
            <motion.circle
              key={`${r}-${c}`}
              cx={144 + c * 28}
              cy={66 + r * 28}
              r="9"
              fill={cell === "1" ? "#ff5a5f" : "#3a4a77"}
              animate={cell === "1" ? { opacity: [1, 0.35, 1] } : undefined}
              transition={cell === "1" ? { repeat: Infinity, duration: 1.6 } : undefined}
            />
          )),
        )}
        {(["A", "B"] as const).map((name) => (
          <g key={name}>
            <circle cx={name === "A" ? 98 : 302} cy="110" r="15" fill="#e6ecf5" />
            <text x={name === "A" ? 98 : 302} y="116" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1d2b4f">{name}</text>
          </g>
        ))}
        <text x="200" y="238" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1d2b4f">{BOARD_LABEL[board]}</text>
      </svg>

      <ul className="flex flex-col gap-2">
        {ports.map((p, i) => (
          <li key={`${p.component}-${i}`} className="flex items-start gap-3 rounded-2xl border-2 p-3" style={{ borderColor: CABLE_COLOR["Built-in"] }}>
            <span className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: CABLE_COLOR["Built-in"] }} aria-hidden />
            <div className="min-w-0 text-sm">
              <p className="font-extrabold">{p.labelVi}</p>
              <p className="text-ink/70">{p.pinInfo.microbit}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The five big rings on the micro:bit's edge, left to right as printed on the board. */
const EDGE_RINGS = [
  { id: "P0", x: 78 },
  { id: "P1", x: 139 },
  { id: "P2", x: 200 },
  { id: "3V", x: 261 },
  { id: "GND", x: 322 },
] as const;
type Ring = (typeof EDGE_RINGS)[number]["id"];

/** Crocodile clip colours, the way the MakeCode project pictures use them: red for 3V, black for GND. */
const CLIP_COLOR: Record<Ring, string> = { P0: "#ffc83d", P1: "#ff8c1a", P2: "#2fd6a0", "3V": "#ff5a5f", GND: "#1d2b4f" };

/** The power rings a clipped-on part needs next to its signal pin. */
const POWER_OF: Partial<Record<HardwareComponentType, Ring[]>> = {
  servo_sg90: ["3V", "GND"],
  servo_360: ["3V", "GND"],
  led_red: ["GND"],
  foil_touch: ["GND"],
  nail_probe: ["3V"],
};

const PART_SHORT: Partial<Record<HardwareComponentType, string>> = {
  servo_sg90: "Servo",
  servo_360: "Servo 360°",
  led_red: "Đèn LED",
  foil_touch: "Giấy bạc",
  nail_probe: "Đinh",
};

/** MakeCode-style projects: parts clipped straight onto the rings of the micro:bit with crocodile clips. */
function EdgeClipDiagram({ ports, board }: { ports: PortMapping[]; board: MicrobitBoard }) {
  const clipped = ports.filter((p): p is PortMapping & { port: EdgePortType } => p.port in EDGE_PORT_REFERENCE);
  const partOn = new Map<Ring, string>();
  const used = new Set<Ring>();
  for (const p of clipped) {
    const ring = EDGE_PORT_REFERENCE[p.port].short as Ring;
    used.add(ring);
    partOn.set(ring, PART_SHORT[p.component] ?? p.component);
    for (const power of POWER_OF[p.component] ?? []) used.add(power);
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-extrabold">
          <Cable className="h-5 w-5 text-sky" aria-hidden /> Kẹp dây vào các vòng của micro:bit
        </p>
        <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-bold">{BOARD_LABEL[board]}</span>
      </div>

      <svg
        viewBox="0 0 400 330"
        className="w-full rounded-2xl bg-sky/10"
        role="img"
        aria-label={`Mạch micro:bit với dây kẹp cá sấu ở các vòng ${[...used].join(", ")}`}
      >
        <rect x="30" y="12" width="340" height="236" rx="22" fill="#1d2b4f" />
        {Array.from({ length: 25 }, (_, i) => (
          <circle key={i} cx={164 + (i % 5) * 18} cy={44 + Math.floor(i / 5) * 18} r="5" fill="#3a4a77" />
        ))}
        {(["A", "B"] as const).map((name) => (
          <g key={name}>
            <circle cx={name === "A" ? 92 : 308} cy="80" r="15" fill="#e6ecf5" />
            <text x={name === "A" ? 92 : 308} y="86" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1d2b4f">{name}</text>
          </g>
        ))}
        {EDGE_RINGS.map((ring) => {
          const on = used.has(ring.id);
          const color = CLIP_COLOR[ring.id];
          return (
            <g key={ring.id}>
              <circle cx={ring.x} cy="200" r="24" fill="#ffc83d" stroke={on ? color : "#d9a416"} strokeWidth={on ? 5 : 2} />
              <circle cx={ring.x} cy="200" r="10" fill="#e6f4ff" />
              <text x={ring.x} y="166" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fffaf0">{ring.id}</text>
              {on && (
                <>
                  <motion.path
                    d={`M${ring.x} 214 C${ring.x} 250, ${ring.x} 262, ${ring.x} 288`}
                    stroke={color}
                    strokeWidth="7"
                    strokeLinecap="round"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8 }}
                  />
                  <rect x={ring.x - 9} y="206" width="18" height="22" rx="5" fill={color} stroke="#fffaf0" strokeWidth="2" />
                  <text x={ring.x} y="310" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1d2b4f">
                    {partOn.get(ring.id) ?? (ring.id === "3V" ? "Nguồn +" : "Nối đất")}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      <ul className="flex flex-col gap-2">
        {ports.map((p, i) => (
          <li key={`${p.port}-${p.component}-${i}`} className="flex items-start gap-3 rounded-2xl border-2 p-3" style={{ borderColor: CABLE_COLOR[p.cableType] }}>
            <span className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: CABLE_COLOR[p.cableType] }} aria-hidden />
            <div className="min-w-0 text-sm">
              <p className="font-extrabold">
                {p.port === "ONBOARD" ? "Trên mạch" : p.port in EDGE_PORT_REFERENCE ? `Vòng ${EDGE_PORT_REFERENCE[p.port as EdgePortType].short}` : p.port}: {p.labelVi}
              </p>
              <p className="text-ink/70">{CABLE_LABEL[p.cableType]}</p>
              <p className="font-mono text-xs text-ink/70">{p.pinInfo.microbit}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PortDiagram({ ports, board }: { ports: PortMapping[]; board: MicrobitBoard }) {
  if (isWireFree({ hardwarePorts: ports })) return <WireFreeCard ports={ports} board={board} />;
  if (ports.some((p) => p.port in EDGE_PORT_REFERENCE)) return <EdgeClipDiagram ports={ports} board={board} />;
  const isWom = ports.some((p) => p.port in WOM_PORT_REFERENCE);
  const reference: Record<string, { voltage: string }> = isWom ? WOM_PORT_REFERENCE : SNAPLAB_PORT_REFERENCE;
  const sockets = isWom ? womSockets(new Set(ports.map((p) => p.port))) : SOCKETS;
  const boardTitle = isWom ? "Mạch mở rộng World of Module" : "Mạch mở rộng Super:bit";
  const wired = new Map(ports.filter((p) => p.port in reference).map((p) => [p.port, p]));
  const socketName = new Map<string, string>(sockets.map((s) => [s.port, s.short]));
  const extras = ports.filter((p) => !(p.port in reference));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-extrabold">
          <Cable className="h-5 w-5 text-sky" aria-hidden /> Sơ đồ cắm dây
        </p>
        <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-bold">{BOARD_LABEL[board]}</span>
      </div>

      <svg viewBox="0 0 400 290" className="w-full rounded-2xl bg-sky/10" role="img" aria-label={`Sơ đồ các cổng trên ${boardTitle.toLowerCase()}`}>
        <rect x="80" y="14" width="240" height="262" rx="22" fill="#1d2b4f" />
        <text x="200" y="150" textAnchor="middle" fill="#fffaf0" fontSize="15" fontWeight="800">
          {BOARD_LABEL[board]}
        </text>
        <text x="200" y="170" textAnchor="middle" fill="#9ad4ff" fontSize="11" fontWeight="700">
          {isWom ? "World of Module" : "Super:bit"}
        </text>
        {sockets.map((s) => {
          const mapping = wired.get(s.port);
          const color = mapping ? CABLE_COLOR[mapping.cableType] : "#cbd5e1";
          const left = s.x < 100;
          return (
            <g key={s.port}>
              <motion.rect
                x={left ? 62 : 318}
                y={s.y}
                width="20"
                height="36"
                rx="6"
                fill={color}
                animate={mapping ? { opacity: [1, 0.55, 1] } : { opacity: 0.6 }}
                transition={mapping ? { repeat: Infinity, duration: 1.8 } : undefined}
              />
              {mapping && (
                <path
                  d={left ? `M62 ${s.y + 18} H${28}` : `M338 ${s.y + 18} H${372}`}
                  stroke={color}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}
              <text
                x={left ? 90 : 310}
                y={s.y + 22}
                textAnchor={left ? "start" : "end"}
                fill={mapping ? "#fffaf0" : "#8794b3"}
                fontSize="11"
                fontWeight="800"
              >
                {s.short}
              </text>
              {mapping && (
                <circle cx={left ? 18 : 382} cy={s.y + 18} r="9" fill={color} stroke="#1d2b4f" strokeWidth="2" />
              )}
            </g>
          );
        })}
      </svg>

      <ul className="flex flex-col gap-2">
        {ports.map((p, i) => {
          const ref = reference[p.port] ?? null;
          return (
            <li key={`${p.port}-${p.component}-${i}`} className="flex items-start gap-3 rounded-2xl border-2 p-3" style={{ borderColor: CABLE_COLOR[p.cableType] }}>
              <span className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: CABLE_COLOR[p.cableType] }} aria-hidden />
              <div className="min-w-0 text-sm">
                <p className="font-extrabold">
                  {p.port === "ONBOARD" ? "Trên mạch" : p.port === "WEBCAM" ? "Webcam" : p.port === "MIC" ? "Micro" : socketName.has(p.port) ? `Cổng ${socketName.get(p.port)}` : p.port}: {p.labelVi}
                </p>
                <p className="text-ink/70">{CABLE_LABEL[p.cableType]}</p>
                <p className="font-mono text-xs text-ink/70">
                  {p.pinInfo.microbit}
                  {ref ? ` · ${ref.voltage}` : ""}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {extras.length === 0 && wired.size === 0 && <p className="text-sm text-ink/70">Bài này không cần nối thêm dây nào.</p>}
    </div>
  );
}
