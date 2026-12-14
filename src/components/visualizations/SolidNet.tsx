import { useEffect, useMemo, useRef, useState } from 'react';

/*
 * A 3D solid that unfolds into its net.
 *
 * Every solid is built from ONE shared list of 3D vertices, and every face refers to
 * those vertices by index. Adjacent faces therefore use the very same coordinates for
 * their common edge, so edges always meet exactly at the vertices.
 *
 * Each face (except the root/base) is hinged to a parent face along a shared edge.
 * Unfolding rotates every face about its hinge by t × (its fold angle), composing the
 * parent's transform, so at t = 1 all faces lie flat in the plane of the base: the net.
 */

import type { Kind, Solid, V3 } from '../solids/solidSpecs';
import { PX_PER_CM } from '../instruments/geometry';

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Rigid transform: p ↦ R·p + T (R stored row-major). */
interface Xf { R: number[]; T: V3 }
const ID: Xf = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], T: [0, 0, 0] };
const rot = (R: number[], p: V3): V3 => [
    R[0] * p[0] + R[1] * p[1] + R[2] * p[2],
    R[3] * p[0] + R[4] * p[1] + R[5] * p[2],
    R[6] * p[0] + R[7] * p[1] + R[8] * p[2],
];
const apply = (x: Xf, p: V3): V3 => add(rot(x.R, p), x.T);
const compose = (a: Xf, b: Xf): Xf => {
    // (a∘b)(p) = Ra(Rb p + Tb) + Ta
    const R = new Array(9).fill(0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++) R[i * 3 + j] += a.R[i * 3 + k] * b.R[k * 3 + j];
    return { R, T: add(rot(a.R, b.T), a.T) };
};
/** Rotation by angle θ about the line through point a with unit direction u (Rodrigues). */
function axisRot(a: V3, u: V3, th: number): Xf {
    const c = Math.cos(th), s = Math.sin(th), C = 1 - c;
    const [x, y, z] = u;
    const R = [
        c + x * x * C, x * y * C - z * s, x * z * C + y * s,
        y * x * C + z * s, c + y * y * C, y * z * C - x * s,
        z * x * C - y * s, z * y * C + x * s, c + z * z * C,
    ];
    return { R, T: sub(a, rot(R, a)) };
}

// ---------------------------------------------------------------- geometry prep (once per shape)

interface Prep {
    solid: Solid;
    normals: V3[];            // outward normals in the closed solid
    hinge: (Xf & { th: number; a: V3; u: V3 } | null)[];
    order: number[];          // parents before children
    neighbour: Map<string, number[]>;
}

const ekey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function prepare(solid: Solid): Prep {
    const { V, F } = solid;
    const centre = mul(V.reduce(add, [0, 0, 0] as V3), 1 / V.length);
    const normals = F.map(f => {
        // Newell normal, flipped to point away from the solid's centre.
        let n: V3 = [0, 0, 0];
        f.v.forEach((vi, i) => {
            const p = V[vi], q = V[f.v[(i + 1) % f.v.length]];
            n = add(n, [(p[1] - q[1]) * (p[2] + q[2]), (p[2] - q[2]) * (p[0] + q[0]), (p[0] - q[0]) * (p[1] + q[1])]);
        });
        n = norm(n);
        const fc = mul(f.v.reduce((s, vi) => add(s, V[vi]), [0, 0, 0] as V3), 1 / f.v.length);
        return dot(n, sub(fc, centre)) < 0 ? mul(n, -1) : n;
    });
    const hinge = F.map((f, i) => {
        if (f.parent < 0) return null;
        const shared = f.v.filter(v => F[f.parent].v.includes(v));
        const a = V[shared[0]], u = norm(sub(V[shared[1]], a));
        const nF = normals[i], nP = normals[f.parent];
        const th = Math.atan2(dot(cross(nF, nP), u), dot(nF, nP)); // turns nF onto nP
        return { ...ID, th, a, u };
    });
    const order: number[] = [];
    const seen = new Set<number>();
    const visit = (i: number) => { if (seen.has(i)) return; if (F[i].parent >= 0) visit(F[i].parent); seen.add(i); order.push(i); };
    F.forEach((_, i) => visit(i));
    const neighbour = new Map<string, number[]>();
    F.forEach((f, i) => f.v.forEach((v, j) => {
        const k = ekey(v, f.v[(j + 1) % f.v.length]);
        neighbour.set(k, [...(neighbour.get(k) ?? []), i]);
    }));
    return { solid, normals, hinge, order, neighbour };
}

// ---------------------------------------------------------------- per-frame layout

const smooth = (t: number) => t * t * (3 - 2 * t);
const EL0 = (22 * Math.PI) / 180;

interface Projected { pts: [number, number][]; depth: number; front: boolean; worldN: V3 }

/**
 * Faces in screen units (cm). The camera starts at a 3D angle and ends exactly top-down
 * (yaw 0, elevation 90°), so the finished net is drawn at true size and can be measured.
 */
function layout(p: Prep, t: number, yaw0: number, el0: number = EL0) {
    const { solid: { V, F }, normals, hinge, order } = p;
    const xf: Xf[] = new Array(F.length);
    for (const i of order) {
        const h = hinge[i];
        xf[i] = h ? compose(xf[F[i].parent], axisRot(h.a, h.u, h.th * t)) : ID;
    }
    const s = smooth(t);
    const yaw = yaw0 * (1 - s), el = el0 + (Math.PI / 2 - el0) * s;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ce = Math.cos(el), se = Math.sin(el);
    const view: V3 = [sy * ce, se, -cy * ce]; // direction towards the viewer, in world space
    const project = (q: V3): [number, number, number] => {
        const xr = q[0] * cy + q[2] * sy;
        const zr = -q[0] * sy + q[2] * cy;
        return [xr, -(q[1] * ce + zr * se), q[1] * se - zr * ce];
    };
    const faces: Projected[] = F.map((f, i) => {
        let depth = 0;
        const pts = f.v.map(vi => { const q = project(apply(xf[i], V[vi])); depth += q[2]; return [q[0], q[1]] as [number, number]; });
        const worldN = rot(xf[i].R, normals[i]);
        return { pts, depth: depth / f.v.length, front: dot(worldN, view) > 0, worldN };
    });
    const marks = p.solid.marks.map(m => {
        const a = project(apply(xf[m.face], m.a)), b = project(apply(xf[m.face], m.b));
        return { a: [a[0], a[1]] as [number, number], b: [b[0], b[1]] as [number, number] };
    });
    return { faces, marks, project };
}

// ---------------------------------------------------------------- drawing helpers

const PALETTE: Record<Kind, [number, number, number]> = { base: [147, 197, 253], lateral: [253, 224, 140] };
const LIGHT = norm([-0.4, 0.9, -0.5]);
function shade(kind: Kind, n: V3) {
    const k = 0.78 + 0.22 * Math.abs(dot(n, LIGHT));
    const [r, g, b] = PALETTE[kind];
    return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
}
const STROKE = '#1e3a8a';
const MARK = '#dc2626';
/** Drawn at the lab's ruler scale, so 1 cm on the net is 1 cm on the ruler. */
const SCALE = PX_PER_CM;

/** The user's 3D view of the closed solid: turn (yaw) and tilt (elevation), in radians. */
export interface View { yaw: number; el: number }
export const defaultView = (yawDeg: number): View => ({ yaw: (yawDeg * Math.PI) / 180, el: EL0 });
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Solid ↔ Net animation state, kept by the lab so the slider can live in the fixed header. */
export function useUnfold() {
    const [t, setT] = useState(0);
    const [playing, setPlaying] = useState(false);
    const raf = useRef(0);
    const dir = useRef(1);
    const tRef = useRef(0);
    tRef.current = t;
    useEffect(() => {
        if (!playing) return;
        let last = performance.now();
        const tick = (now: number) => {
            const dt = (now - last) / 2200; last = now;
            const n = Math.min(1, Math.max(0, tRef.current + dir.current * dt));
            tRef.current = n;
            setT(n);
            if (n >= 1 || n <= 0) setPlaying(false); else raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf.current);
    }, [playing]);
    const toggle = () => { dir.current = t >= 1 ? -1 : 1; setPlaying(p => !p); };
    const set = (v: number) => { setPlaying(false); setT(v); };
    const reset = () => { setPlaying(false); setT(0); };
    return { t, playing, toggle, set, reset };
}

/** The "Open the net" row for the slider card: play button + Solid ↔ Net slider. */
export function UnfoldControl({ u }: { u: ReturnType<typeof useUnfold> }) {
    const { t, playing } = u;
    const cap = { fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as const, letterSpacing: '.04em' };
    return (
        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 4, display: 'grid', gridTemplateColumns: '5.5rem minmax(0, 1fr)', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#334155', display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                <button type="button" onClick={u.toggle}
                    title={playing ? 'Pause' : t >= 1 ? 'Fold up' : 'Unfold'} aria-label={playing ? 'Pause' : t >= 1 ? 'Fold up' : 'Unfold'}
                    style={{ border: 0, borderRadius: 6, padding: '3px 7px', fontWeight: 700, cursor: 'pointer', background: '#334155', color: 'white', fontSize: 11 }}>
                    {playing ? '❚❚' : t >= 1 ? '◀' : '▶'}
                </button>
                Open net
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={cap}>Solid</span>
                <input aria-label="Open the solid into its net" type="range" min={0} max={1} step={0.005} value={t}
                    onChange={e => u.set(Number(e.target.value))} style={{ flex: 1, minWidth: 0, margin: 0, accentColor: '#f97316' }} />
                <span style={cap}>Net</span>
            </div>
        </div>
    );
}

/**
 * Draws the solid at unfolding stage `t`. Before the net is fully open the learner can drag
 * the drawing to turn the solid round in 3D; the camera always ends top-down at t = 1, so
 * the finished net stays at true size for the ruler.
 */
export default function SolidNet({ solid, t, view, onView, caption, ariaName }: {
    solid: Solid; t: number; view: View; onView: (v: View) => void; caption?: string; ariaName: string;
}) {
    const prep = useMemo(() => prepare(solid), [solid]);
    const yaw0 = wrapAngle(view.yaw), el0 = view.el;
    const drag = useRef<{ x: number; y: number; v: View } | null>(null);
    const [dragging, setDragging] = useState(false);
    const canRotate = t < 1;

    // Frame: a rotation-proof circle round the closed solid (so turning it never makes the
    // drawing jump), widened by every stage of the unfolding so far. Its top sits just under
    // the controls, so the solid starts close to its sliders and the net opens downward.
    const box = useMemo(() => {
        const V = prep.solid.V;
        const c = mul(V.reduce(add, [0, 0, 0] as V3), 1 / V.length);
        const R = Math.max(...V.map(v => Math.hypot(...sub(v, c))));
        const pc = layout(prep, 0, yaw0, el0).project(c);
        let x0 = pc[0] - R, y0 = pc[1] - R, x1 = pc[0] + R, y1 = pc[1] + R;
        const ts = [...Array.from({ length: Math.floor(t * 20) + 1 }, (_, k) => k / 20), t];
        for (const tk of ts) for (const f of layout(prep, tk, yaw0, el0).faces) for (const [x, y] of f.pts) {
            x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        }
        const m = 0.6;
        return [(x0 - m) * SCALE, (y0 - m) * SCALE, (x1 - x0 + 2 * m) * SCALE, (y1 - y0 + 2 * m) * SCALE];
    }, [prep, t, yaw0, el0]);

    const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
        if (!canRotate || (e.pointerType === 'mouse' && e.button !== 0)) return;
        drag.current = { x: e.clientX, y: e.clientY, v: { yaw: yaw0, el: el0 } };
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
    };
    const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
        const d = drag.current;
        if (!d) return;
        const k = 0.01; // radians per pixel
        const lim = (89 * Math.PI) / 180;
        onView({ yaw: d.v.yaw - (e.clientX - d.x) * k, el: Math.max(-lim, Math.min(lim, d.v.el + (e.clientY - d.y) * k)) });
    };
    const onUp = () => { drag.current = null; setDragging(false); };

    const { faces, marks } = layout(prep, t, yaw0, el0);
    const closed = t < 0.015;
    const isNet = t >= 1;
    const { F } = prep.solid;

    // Painter's order: far faces first.
    const drawOrder = faces.map((_, i) => i).sort((a, b) => faces[a].depth - faces[b].depth);
    const isHingePair = (a: number, b: number) => F[a].parent === b || F[b].parent === a;

    const edgesOf = (i: number) => {
        const f = F[i], out: { a: [number, number]; b: [number, number] }[] = [];
        f.v.forEach((v, j) => {
            const w = f.v[(j + 1) % f.v.length];
            const nb = (prep.neighbour.get(ekey(v, w)) ?? []).find(k => k !== i);
            let show = true;
            if (nb !== undefined) {
                const crease = dot(prep.normals[i], prep.normals[nb]) < Math.cos((20 * Math.PI) / 180);
                const silhouette = faces[i].front !== faces[nb].front;
                show = crease || silhouette || (!closed && !isHingePair(i, nb));
            }
            if (show) out.push({ a: faces[i].pts[j], b: faces[i].pts[(j + 1) % f.v.length] });
        });
        return out;
    };

    const P = (q: [number, number]) => `${(q[0] * SCALE).toFixed(2)},${(q[1] * SCALE).toFixed(2)}`;
    const centroid = (i: number) => faces[i].pts.reduce((s, q) => [s[0] + q[0] / faces[i].pts.length, s[1] + q[1] / faces[i].pts.length], [0, 0]);

    const markEls = prep.solid.marks.map((m, k) => {
        if (t < 0.85) return null;
        const { a, b } = marks[k];
        const c = centroid(m.face);
        const f = m.guide ? 0.5 : 0.3; // edge letters sit off-centre so they don't collide with guides
        const mx = a[0] + (b[0] - a[0]) * f, my = a[1] + (b[1] - a[1]) * f;
        // Put the letter just inside the face, beside the middle of the length.
        let dx = c[0] - mx, dy = c[1] - my;
        if (m.guide) { const ex = b[0] - a[0], ey = b[1] - a[1]; dx = -ey; dy = ex; if (dx * (c[0] - mx) + dy * (c[1] - my) < 0) { dx = -dx; dy = -dy; } if (Math.hypot(c[0] - mx, c[1] - my) < 0.05) { dx = 1; dy = 0; } }
        const L = Math.hypot(dx, dy) || 1;
        const off = 0.45;
        return (
            <g key={`m${k}`} style={{ pointerEvents: 'none' }} opacity={(t - 0.85) / 0.15}>
                {m.guide && <line x1={a[0] * SCALE} y1={a[1] * SCALE} x2={b[0] * SCALE} y2={b[1] * SCALE} stroke={MARK} strokeWidth={1.8} strokeDasharray="5 4" />}
                <text x={(mx + (dx / L) * off) * SCALE} y={(my + (dy / L) * off) * SCALE} textAnchor="middle" dominantBaseline="middle"
                    fontSize={15} fontWeight={800} fontStyle="italic" fill={MARK} stroke="white" strokeWidth={3} paintOrder="stroke">{m.text}</text>
            </g>
        );
    });

    return (
        <div>
            <svg width={box[2]} height={box[3]} viewBox={box.join(' ')} role="img"
                onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                style={{ display: 'block', margin: '0 auto', flexShrink: 0, cursor: canRotate ? (dragging ? 'grabbing' : 'grab') : 'default', touchAction: canRotate ? 'none' : 'auto', userSelect: 'none' }}
                aria-label={`${ariaName} ${closed ? 'as a solid' : isNet ? 'opened into its net' : 'partly opened'}`}>
                {closed && <>
                    {drawOrder.filter(i => faces[i].front).map(i => (
                        <polygon key={`f${i}`} points={faces[i].pts.map(P).join(' ')} fill={shade(F[i].kind, faces[i].worldN)}
                            stroke={shade(F[i].kind, faces[i].worldN)} strokeWidth={0.6} strokeLinejoin="round" />
                    ))}
                    {[false, true].map(front => drawOrder.filter(i => faces[i].front === front).flatMap(i => edgesOf(i).map((e, k) => (
                        <line key={`e${i}-${k}`} x1={e.a[0] * SCALE} y1={e.a[1] * SCALE} x2={e.b[0] * SCALE} y2={e.b[1] * SCALE}
                            stroke={STROKE} strokeOpacity={front ? 1 : 0.5} strokeWidth={front ? 2.4 : 1.6}
                            strokeDasharray={front ? undefined : '6 5'} strokeLinecap="round" />
                    ))))}
                    {/* round dots exactly on the vertices of the closed solid */}
                    {F.length < 20 && prep.solid.V.map((_, vi) => {
                        const owner = F.findIndex((f, i) => f.v.includes(vi) && faces[i].front);
                        if (owner < 0) return null;
                        const q = faces[owner].pts[F[owner].v.indexOf(vi)];
                        return <circle key={vi} cx={q[0] * SCALE} cy={q[1] * SCALE} r={2.6} fill={STROKE} />;
                    })}
                </>}
                {!closed && drawOrder.map(i => {
                    const f = faces[i];
                    return (
                        <g key={i}>
                            <polygon points={f.pts.map(P).join(' ')} fill={shade(F[i].kind, f.worldN)} stroke={shade(F[i].kind, f.worldN)} strokeWidth={0.6} strokeLinejoin="round" />
                            {edgesOf(i).map((e, k) => (
                                <line key={k} x1={e.a[0] * SCALE} y1={e.a[1] * SCALE} x2={e.b[0] * SCALE} y2={e.b[1] * SCALE}
                                    stroke={STROKE} strokeWidth={2} strokeLinecap="round" />
                            ))}
                        </g>
                    );
                })}
                {t > 0.85 && F.map((f, i) => {
                    if (!f.label) return null;
                    const c = centroid(i);
                    return <text key={`l${i}`} x={c[0] * SCALE} y={c[1] * SCALE + 18} textAnchor="middle" dominantBaseline="middle"
                        fontSize={12} fontWeight={600} fill="#475569" stroke="white" strokeWidth={3} paintOrder="stroke" opacity={(t - 0.85) / 0.15} style={{ pointerEvents: 'none' }}>{f.label}</text>;
                })}
                {markEls}
            </svg>
        </div>
    );
}

/** A sphere drawn at true size (it has no net), with its radius marked for measuring. */
export function SphereView({ r }: { r: number }) {
    const R = r * SCALE, m = 20, W = 2 * R + 2 * m;
    return (
        <svg width={W} height={W} viewBox={`${-R - m} ${-R - m} ${W} ${W}`} style={{ display: 'block', margin: '0 auto' }} role="img" aria-label="Sphere with its radius marked">
            <defs><radialGradient id="sph" cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#dbeafe" /><stop offset="1" stopColor="#60a5fa" /></radialGradient></defs>
            <circle r={R} fill="url(#sph)" stroke={STROKE} strokeWidth={2.4} />
            <ellipse rx={R} ry={R * 0.28} fill="none" stroke={STROKE} strokeWidth={1.4} strokeDasharray="6 5" strokeOpacity={0.6} />
            <line x1={0} y1={0} x2={R} y2={0} stroke={MARK} strokeWidth={1.8} strokeDasharray="5 4" />
            <circle r={3} fill={STROKE} />
            <text x={R / 2} y={-10} textAnchor="middle" fontSize={15} fontWeight={800} fontStyle="italic" fill={MARK} stroke="white" strokeWidth={3} paintOrder="stroke">r</text>
        </svg>
    );
}
