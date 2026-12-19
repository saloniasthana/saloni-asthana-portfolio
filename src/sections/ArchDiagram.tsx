import { useMemo, useState } from 'react';
import type { Diagram, DiagramNode } from '../data/diagrams';

const NODE_H = 44;

const KIND_STYLE: Record<NonNullable<DiagramNode['kind']>, { stroke: string; fill: string; dash?: string }> = {
  service: { stroke: '#c9a45c', fill: 'rgba(201,164,92,0.10)' },
  external: { stroke: '#a47cff', fill: 'rgba(164,124,255,0.10)', dash: '4 3' },
  store: { stroke: '#5bb8ff', fill: 'rgba(91,184,255,0.10)' },
  actor: { stroke: '#ede3cc', fill: 'rgba(237,227,204,0.06)' },
};

interface Box {
  cx: number;
  cy: number;
  hw: number;
  hh: number;
}

/** Where the line from a box's centre toward (tx, ty) leaves the box. */
function exitPoint(b: Box, tx: number, ty: number): [number, number] {
  const dx = tx - b.cx;
  const dy = ty - b.cy;
  if (dx === 0 && dy === 0) return [b.cx, b.cy];
  const s = Math.min(dx ? b.hw / Math.abs(dx) : Infinity, dy ? b.hh / Math.abs(dy) : Infinity);
  return [b.cx + dx * s, b.cy + dy * s];
}

/** A font size that keeps `text` inside a box `w` wide (em is the font's average glyph width, in ems). */
function fit(text: string, w: number, max: number, em: number): number {
  return Math.min(max, (w - 14) / (text.length * em));
}

/**
 * A case study's architecture as a gold-on-dark SVG. Hovering or focusing a box
 * lights up its connections; the same flow is listed in text for screen readers.
 */
export function ArchDiagram({ diagram, id }: { diagram: Diagram; id: string }) {
  const [active, setActive] = useState<string | null>(null);
  const boxes = useMemo(() => {
    const m = new Map<string, Box>();
    for (const n of diagram.nodes) {
      const w = n.w ?? 120;
      m.set(n.id, { cx: n.x + w / 2, cy: n.y + NODE_H / 2, hw: w / 2, hh: NODE_H / 2 });
    }
    return m;
  }, [diagram]);

  const linked = useMemo(() => {
    if (!active) return null;
    const s = new Set([active]);
    for (const e of diagram.edges) {
      if (e.from === active) s.add(e.to);
      if (e.to === active) s.add(e.from);
    }
    return s;
  }, [active, diagram]);

  const label = (nid: string) => diagram.nodes.find((n) => n.id === nid)?.label ?? nid;
  const markerId = `arrow-${id}`;
  const markerOn = `arrow-on-${id}`;

  return (
    // the diagrams are the costliest thing to lay out; draw each only as it nears the screen
    <figure className="deferred-render mt-4 rounded-2xl border border-gold/20 bg-[#0a0d24]/70 p-3">
      <figcaption className="eyebrow mb-2 flex items-center justify-between">
        <span>Architecture · {diagram.title}</span>
      </figcaption>
      <svg
        viewBox={`0 0 400 ${diagram.height}`}
        className="h-auto w-full"
        role="group"
        aria-label={`Architecture diagram: ${diagram.title}`}
        aria-describedby={`${id}-desc`}
        onMouseLeave={() => setActive(null)}
      >
        <defs>
          {[
            [markerId, 'rgba(232,207,142,0.55)'],
            [markerOn, '#ffe2a0'],
          ].map(([mid, color]) => (
            <marker key={mid} id={mid} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={color} />
            </marker>
          ))}
        </defs>

        {diagram.groups?.map((g) => (
          <g key={g.label}>
            <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={12} fill="none" stroke="rgba(237,227,204,0.22)" strokeDasharray="5 4" />
            <text
              {...(g.labelAt === 'bottom'
                ? { x: g.x + g.w - 10, y: g.y + g.h - 8, textAnchor: 'end' }
                : { x: g.x + 10, y: g.y + 13, textAnchor: 'start' })}
              fontSize={8.5} fill="rgba(237,227,204,0.5)" fontFamily="var(--font-mono)">
              {g.label}
            </text>
          </g>
        ))}

        {diagram.edges.map((e) => {
          const a = boxes.get(e.from)!;
          const b = boxes.get(e.to)!;
          const [x1, y1] = exitPoint(a, b.cx, b.cy);
          const [x2, y2] = exitPoint(b, a.cx, a.cy);
          const on = active !== null && (e.from === active || e.to === active);
          const dim = active !== null && !on;
          return (
            <g key={`${e.from}-${e.to}`} style={{ transition: 'opacity 0.2s' }} opacity={dim ? 0.18 : 1}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={on ? '#ffe2a0' : 'rgba(232,207,142,0.5)'}
                strokeWidth={on ? 2 : 1.2}
                markerEnd={`url(#${on ? markerOn : markerId})`}
              />
              {e.label && (
                <text
                  {...(Math.abs(x2 - x1) > Math.abs(y2 - y1)
                    ? { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 5, textAnchor: 'middle' }
                    : { x: (x1 + x2) / 2 + 6, y: (y1 + y2) / 2 + 3, textAnchor: 'start' })}
                  fontSize={8.5} fill="rgba(237,227,204,0.7)" fontFamily="var(--font-mono)">
                  {e.label}
                </text>
              )}
            </g>
          );
        })}

        {diagram.nodes.map((n) => {
          const w = n.w ?? 120;
          const st = KIND_STYLE[n.kind ?? 'service'];
          const dim = linked !== null && !linked.has(n.id);
          const on = active === n.id;
          return (
            <g
              key={n.id}
              tabIndex={0}
              role="button"
              aria-describedby={`${id}-hint`}
              onMouseEnter={() => setActive(n.id)}
              onFocus={() => setActive(n.id)}
              onBlur={() => setActive(null)}
              className="cursor-default outline-none"
              style={{ transition: 'opacity 0.2s' }}
              opacity={dim ? 0.3 : 1}
            >
              <rect
                x={n.x}
                y={n.y}
                width={w}
                height={NODE_H}
                rx={n.kind === 'actor' ? NODE_H / 2 : 9}
                fill={st.fill}
                stroke={on ? '#ffe2a0' : st.stroke}
                strokeWidth={on ? 2 : 1.2}
                strokeDasharray={st.dash}
              />
              <text x={n.x + w / 2} y={n.y + (n.sub ? 18 : 26)} textAnchor="middle" fontSize={fit(n.label, w, 11, 0.72)} fill="#ede3cc" fontFamily="var(--font-display)" fontWeight={600}>
                {n.label}
              </text>
              {n.sub && (
                <text x={n.x + w / 2} y={n.y + 33} textAnchor="middle" fontSize={fit(n.sub, w, 8.5, 0.6)} fill="rgba(237,227,204,0.65)" fontFamily="var(--font-mono)">
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <span id={`${id}-hint`} className="sr-only">
        Highlights its connections
      </span>
      <ul id={`${id}-desc`} className="sr-only">
        {diagram.edges.map((e) => (
          <li key={`${e.from}-${e.to}`}>
            {label(e.from)} to {label(e.to)}
            {e.label ? ` (${e.label})` : ''}
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.62rem] text-parchment/50">
        <span><span className="text-gold-light">▭</span> built by me</span>
        <span><span className="text-[#5bb8ff]">▭</span> data</span>
        <span><span className="text-[#a47cff]">▭</span> outside service</span>
      </p>
    </figure>
  );
}
