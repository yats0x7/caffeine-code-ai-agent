"use client";

import { compile } from "mathjs";
import { useMemo, useRef, useState } from "react";

// Categorical slots in fixed order, validated for colour-blind separation on the
// paper surface (#f8f2e7). Labels and legend text stay in ink, never series colour.
const SERIES = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100"];
const W = 560;
const H = 320;
const PAD = { l: 52, t: 16, b: 44 };
const SAMPLES = 160;

type Curve = { expr: string; label: string };

function niceTicks(lo: number, hi: number, count: number) {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
}

function fmt(n: number) {
  if (Math.abs(n) >= 10000) return `${+(n / 1000).toFixed(0)}k`;
  if (Math.abs(n) >= 1000) return `${+(n / 1000).toFixed(1)}k`;
  return `${+n.toFixed(Math.abs(n) < 10 ? 2 : 0)}`;
}

export function Graph({
  title,
  xLabel,
  yLabel,
  xMin,
  xMax,
  curves,
}: {
  title: string | null;
  xLabel: string | null;
  yLabel: string | null;
  xMin: number;
  xMax: number;
  curves: Curve[];
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  // room on the right for the longest end label (Kalam bold at 16px is about 8.6px a character)
  const padR = Math.min(200, 28 + Math.max(4, ...curves.map((c) => c.label.length)) * 8.6);

  const plot = useMemo(() => {
    const series = curves.slice(0, SERIES.length).map((c, i) => {
      let fn: ((x: number) => number) | null = null;
      try {
        const code = compile(c.expr);
        fn = (x) => Number(code.evaluate({ x }));
      } catch {
        fn = null;
      }
      const pts: [number, number][] = [];
      for (let k = 0; k <= SAMPLES; k++) {
        const x = xMin + ((xMax - xMin) * k) / SAMPLES;
        let y = NaN;
        try {
          y = fn ? fn(x) : NaN;
        } catch {}
        pts.push([x, y]);
      }
      return { ...c, color: SERIES[i], pts, ok: pts.filter((p) => Number.isFinite(p[1])).length > 1 };
    });
    const ys = series.flatMap((s) => s.pts.map((p) => p[1]).filter(Number.isFinite));
    let yMin = Math.min(0, ...ys);
    let yMax = Math.max(...ys, 1);
    if (!Number.isFinite(yMin)) yMin = 0;
    if (!Number.isFinite(yMax)) yMax = 1;
    yMax += (yMax - yMin) * 0.05;
    const sx = (x: number) => PAD.l + ((x - xMin) / (xMax - xMin)) * (W - PAD.l - padR);
    const sy = (y: number) => H - PAD.b - ((y - yMin) / (yMax - yMin)) * (H - PAD.t - PAD.b);
    return { series, yMin, yMax, sx, sy };
  }, [curves, xMin, xMax, padR]);

  const { series, yMin, yMax, sx, sy } = plot;
  const drawn = series.filter((s) => s.ok);
  const xt = niceTicks(xMin, xMax, 5);
  const yt = niceTicks(yMin, yMax, 4);
  const clampY = (y: number) => Math.min(Math.max(y, yMin), yMax);

  // spread end labels so they don't sit on top of each other
  const ends = drawn
    .map((s) => {
      const last = [...s.pts].reverse().find((p) => Number.isFinite(p[1]))!;
      return { label: s.label, color: s.color, x: sx(last[0]), y: sy(clampY(last[1])) };
    })
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 20);

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return;
    const px = ((e.clientX - box.left) / box.width) * W;
    const k = Math.round(((px - PAD.l) / (W - PAD.l - padR)) * SAMPLES);
    setHover(k < 0 || k > SAMPLES ? null : k);
  }

  const hx = hover === null ? null : xMin + ((xMax - xMin) * hover) / SAMPLES;

  return (
    <figure className="w-full">
      {title && <figcaption className="ink font-hand text-xl font-bold text-ink">{title}</figcaption>}
      {drawn.length > 1 && (
        <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-hand text-base text-ink" aria-hidden="true">
          {drawn.map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span className="inline-block h-[3px] w-4 rounded-full" style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none"
          role="img"
          aria-label={`${title ?? "Graph"}: ${drawn.map((s) => s.label).join(", ")}`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {yt.map((v) => (
            <g key={`y${v}`}>
              <line x1={PAD.l} x2={W - padR} y1={sy(v)} y2={sy(v)} stroke="var(--color-ink-2)" strokeOpacity="0.12" />
              <text x={PAD.l - 8} y={sy(v) + 5} textAnchor="end" className="fill-ink-2 font-hand text-[14px]">
                {fmt(v)}
              </text>
            </g>
          ))}
          {xt.map((v) => (
            <text key={`x${v}`} x={sx(v)} y={H - PAD.b + 20} textAnchor="middle" className="fill-ink-2 font-hand text-[14px]">
              {fmt(v)}
            </text>
          ))}
          <path
            d={`M${PAD.l} ${PAD.t} V${H - PAD.b} H${W - padR + 8}`}
            stroke="var(--color-ink)"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            fill="none"
            pathLength={1}
            className="draw"
            style={{ ["--write" as string]: "600ms" }}
          />
          {xLabel && (
            <text x={(PAD.l + W - padR) / 2} y={H - 6} textAnchor="middle" className="fill-ink font-hand text-[16px]">
              {xLabel}
            </text>
          )}
          {yLabel && (
            <text
              transform={`translate(14 ${(PAD.t + H - PAD.b) / 2}) rotate(-90)`}
              textAnchor="middle"
              className="fill-ink font-hand text-[16px]"
            >
              {yLabel}
            </text>
          )}
          {drawn.map((s, i) => {
            let d = "";
            let pen = false;
            for (const [x, y] of s.pts) {
              if (!Number.isFinite(y)) {
                pen = false;
                continue;
              }
              d += `${pen ? "L" : "M"}${sx(x).toFixed(1)} ${sy(clampY(y)).toFixed(1)} `;
              pen = true;
            }
            return (
              <path
                key={s.label + i}
                d={d}
                stroke={s.color}
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                className="draw"
                style={{ ["--delay" as string]: `${400 + i * 900}ms`, ["--write" as string]: "1100ms" }}
              />
            );
          })}
          {ends.map((e, i) => (
            <g key={e.label} className="ink" style={{ ["--delay" as string]: `${1300 + i * 900}ms` }}>
              <circle cx={e.x} cy={e.y} r="4" fill={e.color} stroke="var(--color-paper)" strokeWidth="2" />
              <text x={e.x + 9} y={e.y + 5} className="fill-ink font-hand text-[16px] font-bold">
                {e.label}
              </text>
            </g>
          ))}
          {hx !== null && hover !== null && (
            <g pointerEvents="none">
              <line x1={sx(hx)} x2={sx(hx)} y1={PAD.t} y2={H - PAD.b} stroke="var(--color-ink)" strokeOpacity="0.35" />
              {drawn.map((s) =>
                Number.isFinite(s.pts[hover][1]) ? (
                  <circle
                    key={s.label}
                    cx={sx(hx)}
                    cy={sy(clampY(s.pts[hover][1]))}
                    r="4.5"
                    fill={s.color}
                    stroke="var(--color-paper)"
                    strokeWidth="2"
                  />
                ) : null,
              )}
            </g>
          )}
        </svg>
        {hx !== null && hover !== null && (
          <div
            className="pointer-events-none absolute top-1 rounded-lg bg-ink px-3 py-2 text-[13px] text-paper"
            style={{
              left: `${(sx(hx) / W) * 100}%`,
              transform: sx(hx) > W / 2 ? "translateX(calc(-100% - 10px))" : "translateX(10px)",
            }}
          >
            <p className="font-semibold tabular">
              {xLabel ?? "x"} = {fmt(hx)}
            </p>
            {drawn.map((s) => (
              <p key={s.label} className="flex items-center gap-2 tabular">
                <span className="inline-block size-2 rounded-full" style={{ background: s.color }} />
                {s.label}: {Number.isFinite(s.pts[hover][1]) ? fmt(s.pts[hover][1]) : "-"}
              </p>
            ))}
          </div>
        )}
      </div>
      <table className="sr-only">
        <caption>{title ?? "Graph"} values</caption>
        <thead>
          <tr>
            <th>{xLabel ?? "x"}</th>
            {drawn.map((s) => (
              <th key={s.label}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {xt.map((x) => {
            const k = Math.round(((x - xMin) / (xMax - xMin)) * SAMPLES);
            return (
              <tr key={x}>
                <td>{fmt(x)}</td>
                {drawn.map((s) => (
                  <td key={s.label}>{Number.isFinite(s.pts[k]?.[1]) ? fmt(s.pts[k][1]) : "-"}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {drawn.length < series.length && (
        <p className="font-hand text-sm text-marker">Some curves couldn&apos;t be drawn from that formula.</p>
      )}
    </figure>
  );
}
