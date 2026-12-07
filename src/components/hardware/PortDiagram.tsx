"use client";

import { motion } from "motion/react";
import { Cable, CheckCircle2 } from "lucide-react";
import {
  SNAPLAB_PORT_REFERENCE,
  WOM_PORT_REFERENCE,
  type HardwarePortType,
  type PortMapping,
  type WomPortType,
} from "@/lib/lessons-data/curriculum";
import { BOARD_LABEL, type MicrobitBoard } from "@/lib/hardware/boards";
import { isWireFree } from "@/lib/lesson-steps";


type Socket = { port: Exclude<HardwarePortType, "ONBOARD" | "WEBCAM" | "MIC">; x: number; y: number; short: string };

/** Physical sockets on the SnapLab PH2.0 shield, laid out as on the board. */
const SOCKETS: Socket[] = [
  { port: "PH2.0-1", x: 30, y: 40, short: "PH2.0-1" },
  { port: "PH2.0-2", x: 30, y: 100, short: "PH2.0-2" },
  { port: "PH2.0-3", x: 30, y: 160, short: "PH2.0-3" },
  { port: "PH2.0-4", x: 30, y: 220, short: "I2C" },
  { port: "SERVO-1", x: 250, y: 40, short: "SERVO-1" },
  { port: "SERVO-2", x: 250, y: 100, short: "SERVO-2" },
  { port: "MOTOR-A", x: 250, y: 160, short: "MOTOR-A" },
  { port: "MOTOR-B", x: 250, y: 220, short: "MOTOR-B" },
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
};

const CABLE_LABEL: Record<PortMapping["cableType"], string> = {
  "PH2.0-4Pin": "Cáp PH2.0 4 chân",
  "Servo-3Pin": "Cáp servo 3 chân",
  "Motor-2Pin": "Dây động cơ 2 chân",
  "Built-in": "Có sẵn trên mạch",
  "Browser-Media": "Dùng thiết bị của trình duyệt",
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

export function PortDiagram({ ports, board }: { ports: PortMapping[]; board: MicrobitBoard }) {
  if (isWireFree({ hardwarePorts: ports })) return <WireFreeCard ports={ports} board={board} />;
  const isWom = ports.some((p) => p.port in WOM_PORT_REFERENCE);
  const reference: Record<string, { voltage: string }> = isWom ? WOM_PORT_REFERENCE : SNAPLAB_PORT_REFERENCE;
  const sockets = isWom ? womSockets(new Set(ports.map((p) => p.port))) : SOCKETS;
  const boardTitle = isWom ? "Mạch mở rộng World of Module" : "Mạch mở rộng SnapLab";
  const wired = new Map(ports.filter((p) => p.port in reference).map((p) => [p.port, p]));
  const extras = ports.filter((p) => !(p.port in reference));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-extrabold">
          <Cable className="h-5 w-5 text-sky" aria-hidden /> Sơ đồ cắm cổng PH2.0
        </p>
        <span className="rounded-full bg-ink/5 px-3 py-1 text-sm font-bold">{BOARD_LABEL[board]}</span>
      </div>

      <svg viewBox="0 0 400 290" className="w-full rounded-2xl bg-sky/10" role="img" aria-label={`Sơ đồ các cổng trên ${boardTitle.toLowerCase()}`}>
        <rect x="80" y="14" width="240" height="262" rx="22" fill="#1d2b4f" />
        <text x="200" y="150" textAnchor="middle" fill="#fffaf0" fontSize="15" fontWeight="800">
          {BOARD_LABEL[board]}
        </text>
        <text x="200" y="170" textAnchor="middle" fill="#9ad4ff" fontSize="11" fontWeight="700">
          {isWom ? "World of Module" : "Mạch mở rộng SnapLab"}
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
                  {p.port === "ONBOARD" ? "Trên mạch" : p.port === "WEBCAM" ? "Webcam" : p.port === "MIC" ? "Micro" : p.port in WOM_PORT_REFERENCE ? `Cổng ${WOM_PORT_REFERENCE[p.port as WomPortType].short}` : p.port}: {p.labelVi}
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
