import { useEffect, useRef, useState } from 'react';
import { Pt, capturePointer, pointIn, releasePointer } from './geometry';

interface DraggableProps {
    pos: Pt;
    onPosChange: (p: Pt) => void;
    zIndex?: number;
    children: React.ReactNode;
    getContainer: () => HTMLDivElement | null;
    /** Keep the whole item inside the container (default true). */
    fullContainment?: boolean;
    style?: React.CSSProperties;
}

/**
 * Drags a positioned item (a solid, a net) around the workspace with mouse, touch
 * or pen. Replaces the mouse-only copy that each activity used to carry.
 */
export default function Draggable({ pos, onPosChange, zIndex = 40, children, getContainer, fullContainment = true, style }: DraggableProps) {
    const [dragging, setDragging] = useState(false);
    const grab = useRef<Pt>({ x: 0, y: 0 });
    const selfRef = useRef<HTMLDivElement>(null);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.stopPropagation();
        const p = pointIn(getContainer(), e);
        grab.current = { x: p.x - pos.x, y: p.y - pos.y };
        capturePointer(e.currentTarget, e.pointerId);
        setDragging(true);
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragging) return;
        const container = getContainer();
        const self = selfRef.current;
        if (!container || !self) return;
        const p = pointIn(container, e);
        let x = p.x - grab.current.x;
        let y = p.y - grab.current.y;
        if (fullContainment) {
            const cr = container.getBoundingClientRect();
            const sr = self.getBoundingClientRect();
            // Visual box offset from pos (transforms can move the box away from left/top).
            const ox = sr.left - cr.left - pos.x;
            const oy = sr.top - cr.top - pos.y;
            if (sr.width <= cr.width) x = Math.min(Math.max(x, -ox), cr.width - sr.width - ox);
            else x = Math.max(x, -ox);
            if (sr.height <= cr.height) y = Math.min(Math.max(y, -oy), cr.height - sr.height - oy);
            else y = Math.max(y, -oy);
        }
        onPosChange({ x, y });
    };

    const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragging) return;
        releasePointer(e.currentTarget, e.pointerId);
        setDragging(false);
    };

    // Pull the item back inside when the container or the item changes size (e.g. a slider grows the solid).
    useEffect(() => {
        if (!fullContainment || dragging) return;
        const container = getContainer();
        const self = selfRef.current;
        if (!container || !self) return;
        const cr = container.getBoundingClientRect();
        const sr = self.getBoundingClientRect();
        let dx = 0;
        let dy = 0;
        if (sr.left < cr.left) dx = cr.left - sr.left;
        else if (sr.right > cr.right && sr.width <= cr.width) dx = cr.right - sr.right;
        if (sr.top < cr.top) dy = cr.top - sr.top;
        else if (sr.bottom > cr.bottom && sr.height <= cr.height) dy = cr.bottom - sr.bottom;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) onPosChange({ x: pos.x + dx, y: pos.y + dy });
    });

    return (
        <div
            ref={selfRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute"
            style={{
                left: pos.x,
                top: pos.y,
                zIndex,
                cursor: dragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                touchAction: 'none',
                ...style,
            }}
        >
            {children}
        </div>
    );
}
