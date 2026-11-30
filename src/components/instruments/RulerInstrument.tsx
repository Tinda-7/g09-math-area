import { useEffect, useRef } from 'react';
import RulerSVG from '../visualizations/RulerSVG';
import {
    Pt, RULER_HANDLE, RULER_ORIGIN, RULER_W, RULER_ZERO_X,
    angleDeg, claimNudge, isDoubleTap, normAngle, nudgeFromKey, pointIn, releaseNudge, rulerZero, TapMemo, toRulerLocal, capturePointer, releasePointer,
} from './geometry';

interface RulerInstrumentProps {
    /** Top-left of the unrotated ruler, in container coordinates. */
    pos: Pt;
    angle: number;
    onPosChange: (p: Pt) => void;
    onAngleChange: (a: number) => void;
    getContainer: () => HTMLDivElement | null;
    zIndex?: number;
    /** Extra content that turns with the ruler (e.g. an angle badge). */
    children?: React.ReactNode;
}

type Drag = { mode: 'move'; dx: number; dy: number } | { mode: 'rotate'; offset: number } | null;

/** How far the ruler's middle must stay inside the workspace when it is let go. */
const KEEP_IN_VIEW = 40;

/**
 * A 15 cm ruler that behaves like the Grade 8 Geometrical Construction ruler:
 * drag the body to move it; drag the round end handle (or Shift+drag) to rotate
 * it about the 0 cm mark on its measuring edge; double-click or double-tap to turn it 90°; arrow keys
 * nudge the last-held ruler 1 mm (Shift: 1 cm). Works with mouse, touch and pen.
 */
export default function RulerInstrument({ pos, angle, onPosChange, onAngleChange, getContainer, zIndex = 50, children }: RulerInstrumentProps) {
    const drag = useRef<Drag>(null);
    const tap = useRef<TapMemo>(null);
    const id = useRef(Symbol('ruler')).current;
    const latest = useRef({ pos, angle, onPosChange });
    latest.current = { pos, angle, onPosChange };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const d = nudgeFromKey(id, e);
            if (!d) return;
            e.preventDefault();
            const { pos: p, onPosChange: set } = latest.current;
            set({ x: p.x + d.x, y: p.y + d.y });
        };
        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); releaseNudge(id); };
    }, [id]);

    /** Release rule: the ruler may hang off the edge, but its middle comes back into view. */
    const keepInView = () => {
        const el = getContainer();
        if (!el) return;
        const { width, height } = el.getBoundingClientRect();
        const a = (angle * Math.PI) / 180;
        const half = RULER_W / 2 - RULER_ZERO_X;
        const z = rulerZero(pos);
        const mid = { x: z.x + half * Math.cos(a), y: z.y + half * Math.sin(a) };
        const cx = Math.min(Math.max(mid.x, KEEP_IN_VIEW), width - KEEP_IN_VIEW);
        const cy = Math.min(Math.max(mid.y, KEEP_IN_VIEW), height - KEEP_IN_VIEW);
        if (Math.abs(cx - mid.x) > 0.5 || Math.abs(cy - mid.y) > 0.5) {
            onPosChange({ x: pos.x + cx - mid.x, y: pos.y + cy - mid.y });
        }
    };

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        claimNudge(id);
        if (isDoubleTap(tap, e)) {
            drag.current = null;
            onAngleChange(normAngle(Math.round(angle) + 90));
            return;
        }
        const p = pointIn(getContainer(), e);
        // Grade 8: the handle grabs within 18 px (34 px by touch) of its centre.
        const local = toRulerLocal(p, pos, angle);
        const grab = e.pointerType === 'mouse' ? RULER_HANDLE.grabMouse : RULER_HANDLE.grabTouch;
        const onHandle = Math.hypot(local.x - RULER_HANDLE.x, local.y - RULER_HANDLE.y) <= grab;
        drag.current = onHandle || e.shiftKey
            ? { mode: 'rotate', offset: angle - angleDeg(rulerZero(pos), p) }
            : { mode: 'move', dx: p.x - pos.x, dy: p.y - pos.y };
        capturePointer(e.currentTarget, e.pointerId);
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (!d) return;
        const p = pointIn(getContainer(), e);
        if (d.mode === 'rotate') onAngleChange(normAngle(angleDeg(rulerZero(pos), p) + d.offset));
        else onPosChange({ x: p.x - d.dx, y: p.y - d.dy });
    };

    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        drag.current = null;
        releasePointer(e.currentTarget, e.pointerId);
        keepInView();
    };

    return (
        <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={e => e.stopPropagation()}
            title="Drag to move. Drag the round handle or Shift+drag to rotate. Double-click to turn 90°. Arrow keys nudge 1 mm (Shift: 1 cm)."
            style={{
                position: 'absolute',
                left: pos.x,
                top: pos.y,
                zIndex,
                transform: `rotate(${angle}deg)`,
                transformOrigin: RULER_ORIGIN,
                cursor: 'grab',
                touchAction: 'none',
                userSelect: 'none',
            }}
        >
            <RulerSVG />
            {children}
        </div>
    );
}
