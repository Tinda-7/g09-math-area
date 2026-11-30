// The Grade 8 Geometrical Construction compass, drawn in SVG, with its part picking,
// resize and rotate rules. The activity owns the state (needle and pencil positions);
// this module draws the compass and turns pointer movement into new positions.
import { Pt, PX_PER_CM, RULER_CM, angleDeg, dist } from './geometry';

// ── Shape (hinge at the origin, legs down +y), copied from Grade 8's Instruments.ts ──
const HINGE_SHIFT = 13;
const LEG = 170;
const g7y = (y: number) => y + HINGE_SHIFT;
/** Hinge to where each tip starts. */
const LEG_LENGTH = LEG + HINGE_SHIFT;
/** Hinge to the needle point (the red tip ends 25 px below LEG_LENGTH). */
const NEEDLE_REACH = g7y(LEG + 15) + 10;
/** Where the strut crosses each leg. */
const STRUT_Y = g7y(50);

/** The pencil is turned about the elbow until its lead sits on the leg's centre line. */
const ELBOW: Pt = { x: 6, y: g7y(LEG - 31) };
const LEAD_TIP_RAW: Pt = { x: 16, y: g7y(LEG + 21) + 3 };
const PENCIL_TURN = (() => {
    const v = { x: LEAD_TIP_RAW.x - ELBOW.x, y: LEAD_TIP_RAW.y - ELBOW.y };
    return (Math.acos(-ELBOW.x / Math.hypot(v.x, v.y)) - Math.atan2(v.y, v.x)) * 180 / Math.PI;
})();

/** Largest opening: 15 cm, or what the legs physically reach. */
export const COMPASS_MIN_R = 20;
export const COMPASS_MAX_R = Math.min(RULER_CM * PX_PER_CM, NEEDLE_REACH * 1.98);

/** Pointer tolerance around a part's visible shape (Grade 8: 10 px mouse, 24 px touch). */
const PART_TOL_MOUSE = 10;
const PART_TOL_TOUCH = 24;
/** The head draws only after the pointer has really moved. */
export const DRAW_START_THRESHOLD = 4;
/** Too close to the needle for a stable angle. */
const ROTATE_DEAD_ZONE = 15;

export type CompassPart = 'needle' | 'pencil' | 'wheel' | 'handle' | 'silent-rotate' | 'move';

const rot = (p: Pt, deg: number): Pt => {
    const a = (deg * Math.PI) / 180;
    return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
};

/** Where the compass is drawn: leg opening, group rotation and mirror, mapping local → workspace. */
export function compassFrame(pin: Pt, pencil: Pt, flipped: boolean) {
    const r = Math.min(Math.max(dist(pin, pencil), 0), COMPASS_MAX_R);
    const theta = (Math.asin(Math.min(1, r / 2 / NEEDLE_REACH)) * 180) / Math.PI;
    const s = flipped ? -1 : 1;
    const phi = r > 0.01 ? angleDeg(pin, pencil) : 0;
    const rho = flipped ? phi + 180 : phi;
    const needle = rot({ x: 0, y: NEEDLE_REACH }, theta);
    const toWS = (p: Pt): Pt => {
        const q = rot({ x: s * (p.x - needle.x), y: p.y - needle.y }, rho);
        return { x: pin.x + q.x, y: pin.y + q.y };
    };
    const toLocal = (p: Pt): Pt => {
        const q = rot({ x: p.x - pin.x, y: p.y - pin.y }, -rho);
        return { x: s * q.x + needle.x, y: q.y + needle.y };
    };
    const transform = `translate(${pin.x} ${pin.y}) rotate(${rho}) scale(${s} 1) translate(${-needle.x} ${-needle.y})`;
    return { theta, rho, s, needle, toWS, toLocal, transform };
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
    const ab = { x: b.x - a.x, y: b.y - a.y };
    const len2 = ab.x * ab.x + ab.y * ab.y;
    if (!len2) return dist(p, a);
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / len2));
    return dist(p, { x: a.x + ab.x * t, y: a.y + ab.y * t });
}

/**
 * Which part the pointer means: the part whose visible shape is nearest, within tolerance
 * (Grade 8's pickNearestPart). Inside the compass's grip box but near no part = 'move'.
 */
export function compassPartAt(p: Pt, pin: Pt, pencil: Pt, flipped: boolean, touch: boolean): CompassPart | null {
    const f = compassFrame(pin, pencil, flipped);
    const W = f.toWS;
    const hinge = W({ x: 0, y: 0 });
    const shapes: { part: CompassPart; a: Pt; b?: Pt; half: number }[] = [
        { part: 'handle', a: W({ x: 0, y: -13 }), b: W({ x: 0, y: 11 }), half: 10 },
        { part: 'silent-rotate', a: W({ x: 0, y: -36 }), b: W({ x: 0, y: -14 }), half: 5 },
        { part: 'wheel', a: W({ x: 0, y: STRUT_Y * Math.cos((f.theta * Math.PI) / 180) }), half: 8 },
        { part: 'pencil', a: hinge, b: pencil, half: 8 },
        { part: 'needle', a: hinge, b: pin, half: 6 },
    ];
    const tol = touch ? PART_TOL_TOUCH : PART_TOL_MOUSE;
    let best: CompassPart | null = null;
    let bestGap = Infinity;
    for (const s of shapes) {
        const d = s.b ? distToSegment(p, s.a, s.b) : dist(p, s.a);
        const gap = d - s.half; // may be negative near the hinge: the nearer centre line wins
        if (gap <= tol && gap < bestGap) { best = s.part; bestGap = gap; }
    }
    if (best) return best;
    const l = f.toLocal(p);
    return Math.abs(l.x) <= 78 && l.y >= -48 && l.y <= LEG_LENGTH + 48 ? 'move' : null;
}

/**
 * Grade 8 resize gain: with the needle fixed, a point a fraction f down the pencil leg moves
 * (1 + f) / 2 as far as the pencil tip, so dividing by that keeps the grabbed spot under the pointer.
 */
export function resizeGain(part: CompassPart, p: Pt, pin: Pt, pencil: Pt, flipped: boolean): number {
    if (part === 'wheel') return 2;
    const hinge = compassFrame(pin, pencil, flipped).toWS({ x: 0, y: 0 });
    const f = Math.min(1, Math.max(0, dist(hinge, p) / Math.max(1, dist(hinge, pencil))));
    return 2 / (1 + f);
}

/** New radius after dragging from `start` to `p` along the needle→pencil axis. */
export function resizedRadius(startR: number, axisDeg: number, start: Pt, p: Pt, gain: number): number {
    const a = (axisDeg * Math.PI) / 180;
    const along = (p.x - start.x) * Math.cos(a) + (p.y - start.y) * Math.sin(a);
    return Math.min(COMPASS_MAX_R, Math.max(COMPASS_MIN_R, startR + along * gain));
}

/** New needle→pencil angle while turning by the head, or null inside the dead zone round the needle. */
export function rotatedAngle(startPhi: number, startPointerDeg: number, pin: Pt, p: Pt): number | null {
    if (dist(pin, p) < ROTATE_DEAD_ZONE) return null;
    return startPhi + angleDeg(pin, p) - startPointerDeg;
}

/*
 * The pencil's stroke, ported from Grade 8 (geo8 b43b5ee). The pencil's angle is accumulated a
 * step at a time, each step the short way round, so a fast flick is still a turn and the
 * ±180° wrap is seamless. The stroke is then the exact arc over min..max of that sweep, and a
 * full turn becomes one closed circle. Joining pointer samples instead left straight chords on
 * fast swings and stacked a new loop on every extra turn.
 */
export interface Sweep { start: number | null; last: number; now: number; min: number; max: number }

export const newSweep = (): Sweep => ({ start: null, last: 0, now: 0, min: 0, max: 0 });

/** Add the pencil's current angle (degrees, needle → pencil). */
export function trackSweep(s: Sweep, angle: number): void {
    if (s.start === null) { s.start = angle; s.last = angle; return; }
    const step = ((angle - s.last + 540) % 360) - 180;
    s.last = angle;
    s.now += step;
    s.min = Math.min(s.min, s.now);
    s.max = Math.max(s.max, s.now);
}

export const sweepSpan = (s: Sweep) => s.max - s.min;

/** SVG path of the stroke so far: the arc over the swept angles, a circle once it reaches 360°. */
export function scribePath(centre: Pt, radius: number, s: Sweep): string {
    if (s.start === null) return '';
    const at = (deg: number) => pointAt(centre, radius, s.start! + deg);
    const f = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    const span = sweepSpan(s);
    if (span >= 360) {
        const a = pointAt(centre, radius, 0), b = pointAt(centre, radius, 180);
        return `M ${f(a)} A ${radius} ${radius} 0 1 1 ${f(b)} A ${radius} ${radius} 0 1 1 ${f(a)} Z`;
    }
    const from = at(s.min), to = at(s.max);
    if (span < 0.5) return `M ${f(from)} L ${f(to)}`;
    // Angles grow clockwise on screen (y down), which is SVG's sweep-flag 1.
    return `M ${f(from)} A ${radius} ${radius} 0 ${span > 180 ? 1 : 0} 1 ${f(to)}`;
}

export function pointAt(pin: Pt, radius: number, deg: number): Pt {
    const a = (deg * Math.PI) / 180;
    return { x: pin.x + radius * Math.cos(a), y: pin.y + radius * Math.sin(a) };
}

// ── Drawing ──────────────────────────────────────────────────────────────────

const PENCIL_TRANSFORM = `rotate(${PENCIL_TURN} ${ELBOW.x} ${ELBOW.y})`;

function NeedleLeg({ theta }: { theta: number }) {
    return (
        <g transform={`rotate(${theta})`}>
            <rect x={-6} y={g7y(-16)} width={12} height={LEG + 6} rx={6} fill="#94a3b8" stroke="#334155" strokeWidth={0.5} />
            <rect x={-4} y={g7y(LEG - 10)} width={8} height={10} rx={1} fill="#475569" />
            <polygon points={`-1.73,${g7y(LEG + 15) - 5} 1.73,${g7y(LEG + 15) - 5} 0,${NEEDLE_REACH}`} fill="#ef4444" />
        </g>
    );
}

function PencilLeg({ theta }: { theta: number }) {
    const y = g7y;
    return (
        <g transform={`rotate(${-theta})`}>
            <path d={`M -6 ${y(-16)} L 6 ${y(-16)} L 6 ${y(LEG - 37)} L 12 ${y(LEG - 37)} L 12 ${y(LEG - 25)} L -6 ${y(LEG - 25)} Z`}
                fill="#94a3b8" stroke="#334155" strokeWidth={0.5} />
            <g transform={PENCIL_TRANSFORM}>
                <rect x={10} y={y(LEG - 43)} width={12} height={24} rx={2} fill="#1e293b" stroke="#0f172a" />
                <rect x={12} y={y(LEG - 71)} width={8} height={80} fill="#fbbf24" stroke="#d97706" />
                <polygon points={`12.54,${y(LEG + 13) - 4} 19.46,${y(LEG + 13) - 4} 16,${y(LEG + 13) + 8}`} fill="#fde047" />
                <polygon points={`14.7,${y(LEG + 21) - 1.5} 17.3,${y(LEG + 21) - 1.5} 16,${y(LEG + 21) + 3}`} fill="#1e293b" />
            </g>
        </g>
    );
}

function Head() {
    return (
        <g>
            {/* Green handle: turn without drawing */}
            <rect x={-4} y={-16} width={8} height={6} rx={3} fill="#166534" stroke="#052e16" strokeWidth={0.5} />
            <rect x={-5} y={-36} width={10} height={24} rx={5} fill="url(#cmp-green)" stroke="#166534" strokeWidth={0.8} />
            <ellipse cx={0} cy={-36} rx={5} ry={2} fill="#bbf7d0" stroke="#166534" strokeWidth={0.5} />
            {/* Black head: turn and draw */}
            <rect x={-10} y={-13} width={20} height={26} rx={6} fill="url(#cmp-barrel)" stroke="#020617" strokeWidth={1} />
            <circle r={5} fill="#94a3b8" stroke="#475569" />
            <line x1={-3} y1={-3} x2={3} y2={3} stroke="#475569" strokeWidth={1} />
            <line x1={-3} y1={3} x2={3} y2={-3} stroke="#475569" strokeWidth={1} />
        </g>
    );
}

interface CompassViewProps {
    pin: Pt;
    pencil: Pt;
    flipped: boolean;
    /** Orange length label above the pencil tip (e.g. "r = 4.0 cm"). */
    label?: string | null;
    /** Orange ring on a point the needle has snapped to. */
    snap?: Pt | null;
    zIndex?: number;
}

/** Draws the compass over the whole workspace; it takes no pointer events (the activity picks parts). */
export function CompassView({ pin, pencil, flipped, label, snap, zIndex = 15 }: CompassViewProps) {
    const f = compassFrame(pin, pencil, flipped);
    const t = (f.theta * Math.PI) / 180;
    const p1 = { x: -STRUT_Y * Math.sin(t), y: STRUT_Y * Math.cos(t) };
    const labelW = label ? label.length * 7.4 + 24 : 0;
    return (
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none', zIndex }}>
            <defs>
                <linearGradient id="cmp-barrel" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#334155" /><stop offset="0.5" stopColor="#0f172a" /><stop offset="1" stopColor="#020617" />
                </linearGradient>
                <linearGradient id="cmp-green" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#dcfce7" /><stop offset="0.5" stopColor="#4ade80" /><stop offset="1" stopColor="#166534" />
                </linearGradient>
            </defs>
            <g transform={f.transform}>
                {/* Strut and adjusting wheel */}
                <line x1={p1.x} y1={p1.y} x2={-p1.x} y2={p1.y} stroke="#94a3b8" strokeWidth={3} strokeDasharray="1 2" />
                <circle cx={0} cy={p1.y} r={8} fill="#cbd5e1" stroke="#64748b" />
                <circle cx={0} cy={p1.y} r={5} fill="none" stroke="#94a3b8" strokeWidth={1} strokeDasharray="2 2" />
                <NeedleLeg theta={f.theta} />
                <PencilLeg theta={f.theta} />
                <Head />
            </g>
            {snap && <circle cx={snap.x} cy={snap.y} r={7} fill="none" stroke="#f97316" strokeWidth={2} />}
            {label && (
                <g transform={`translate(${pencil.x} ${pencil.y - 28})`}>
                    <rect x={-labelW / 2} y={-11} width={labelW} height={22} rx={6} fill="#f97316" />
                    <text textAnchor="middle" y={4.5} fontFamily="Roboto, sans-serif" fontSize={13} fontWeight="bold" fill="#ffffff">{label}</text>
                </g>
            )}
        </svg>
    );
}
