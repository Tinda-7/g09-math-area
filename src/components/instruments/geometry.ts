// Shared instrument geometry and pointer helpers. Behaviour follows the Grade 8
// Geometrical Construction lab's instruments; the scale is this lab's 30 px per cm.

export type Pt = { x: number; y: number };

export const PX_PER_CM = 30;
export const PX_PER_MM = PX_PER_CM / 10;

/**
 * Ruler drawn like the Grade 8 Geometrical Construction ruler: 10 px before 0 cm, 15 cm of
 * marks, then 50 px for the rotation handle; 50 px tall. It measures along its top edge.
 */
export const RULER_CM = 15;
export const RULER_ZERO_X = 10;
export const RULER_W = RULER_ZERO_X + RULER_CM * PX_PER_CM + 50;
export const RULER_H = 50;
/** Rotate handle (centre in ruler coordinates) and its grab radius for mouse / touch. */
export const RULER_HANDLE = { x: RULER_W - 15, y: RULER_H / 2, r: 12, grabMouse: 18, grabTouch: 34 };

/** CSS transform-origin that makes a ruler rotate about its 0 cm mark on the measuring edge. */
export const RULER_ORIGIN = `${RULER_ZERO_X}px 0px`;

/** Where a ruler's 0 cm mark (on its measuring edge) is in container coordinates, at any angle. */
export function rulerZero(pos: Pt): Pt {
    return { x: pos.x + RULER_ZERO_X, y: pos.y };
}

/** A container point in the ruler's own frame: x from the ruler's left end, y from the measuring edge (into the ruler is +). */
export function toRulerLocal(p: Pt, pos: Pt, angleDeg: number): Pt {
    const z = rulerZero(pos);
    const a = (-angleDeg * Math.PI) / 180;
    const dx = p.x - z.x;
    const dy = p.y - z.y;
    return {
        x: dx * Math.cos(a) - dy * Math.sin(a) + RULER_ZERO_X,
        y: dx * Math.sin(a) + dy * Math.cos(a),
    };
}

/** True when a ruler-frame point is on the ruler or within `tol` px outside its measuring edge. */
export function onRuler(local: Pt, tol: number, minX = 0): boolean {
    return local.y >= -tol && local.y <= RULER_H && local.x >= minX && local.x <= RULER_W;
}

/** Container point at distance `along` (px) from 0 cm on the ruler's measuring edge. */
export function rulerEdgePoint(pos: Pt, angle: number, along: number): Pt {
    const a = (angle * Math.PI) / 180;
    const z = rulerZero(pos);
    return { x: z.x + along * Math.cos(a), y: z.y + along * Math.sin(a) };
}

export function dist(a: Pt, b: Pt): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export function angleDeg(from: Pt, to: Pt): number {
    return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
}

/** Normalise an angle to [0, 360). */
export function normAngle(a: number): number {
    return ((a % 360) + 360) % 360;
}

/** Pointer position relative to a container element. */
export function pointIn(el: HTMLElement | null, e: { clientX: number; clientY: number }): Pt {
    const r = el?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
}

/** Double-click / double-tap detector that works for mouse, touch and pen alike. */
export type TapMemo = { t: number; x: number; y: number } | null;
export function isDoubleTap(memo: { current: TapMemo }, e: { clientX: number; clientY: number; timeStamp: number }): boolean {
    const prev = memo.current;
    const hit = !!prev && e.timeStamp - prev.t < 350 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 24;
    memo.current = hit ? null : { t: e.timeStamp, x: e.clientX, y: e.clientY };
    return hit;
}

/** True when a key event is aimed at a form field, so instrument shortcuts must ignore it. */
export function isTypingTarget(t: EventTarget | null): boolean {
    const el = t as HTMLElement | null;
    if (!el || !el.tagName) return false;
    return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

/**
 * Arrow-key nudge for the last-held instrument: 1 mm per press, Shift for 1 cm.
 * Only one instrument listens at a time (the one most recently pressed).
 */
let activeNudgeTarget: symbol | null = null;
export function claimNudge(id: symbol) { activeNudgeTarget = id; }
export function releaseNudge(id: symbol) { if (activeNudgeTarget === id) activeNudgeTarget = null; }
export function nudgeFromKey(id: symbol, e: KeyboardEvent): Pt | null {
    if (activeNudgeTarget !== id || isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return null;
    const step = e.shiftKey ? PX_PER_CM : PX_PER_MM;
    switch (e.key) {
        case 'ArrowLeft': return { x: -step, y: 0 };
        case 'ArrowRight': return { x: step, y: 0 };
        case 'ArrowUp': return { x: 0, y: -step };
        case 'ArrowDown': return { x: 0, y: step };
        default: return null;
    }
}

/** Capture a pointer so moves keep coming after it leaves the element. Never throws (stale or synthetic ids). */
export function capturePointer(el: Element | null | undefined, pointerId: number) {
    try { el?.setPointerCapture(pointerId); } catch { /* pointer no longer active */ }
}

export function releasePointer(el: Element | null | undefined, pointerId: number) {
    try { if (el?.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId); } catch { /* already released */ }
}
