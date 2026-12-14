import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent as RPointerEvent } from 'react';

/** A draggable pop-up holder with a red close button, shared by both calculators. */
export function CalcShell({ width, label, onClose, children, startRight = 330 }: {
    width: number; label: string; onClose: () => void; children: ReactNode; startRight?: number;
}) {
    const [pos, setPos] = useState(() => ({ x: Math.max(8, window.innerWidth - width - startRight), y: 40 }));
    const drag = useRef<{ dx: number; dy: number } | null>(null);
    const boxRef = useRef<HTMLDivElement>(null);
    // On small or short screens the calculator is scaled down so all of it fits, and kept inside the window.
    const [scale, setScale] = useState(1);
    useEffect(() => {
        const fit = () => {
            const h = boxRef.current?.offsetHeight ?? 540;
            const sc = Math.min(1, (window.innerHeight - 16) / h, (window.innerWidth - 16) / width);
            setScale(sc);
            setPos(p => ({
                x: Math.min(Math.max(4, p.x), Math.max(4, window.innerWidth - width * sc - 4)),
                y: Math.min(Math.max(4, p.y), Math.max(4, window.innerHeight - h * sc - 4)),
            }));
        };
        fit();
        window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
    }, [width]);
    const onDown = (e: RPointerEvent<HTMLDivElement>) => {
        if ((e.target as Element).closest('button, [role=button]')) return;
        drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const onMove = (e: RPointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        setPos({
            x: Math.min(Math.max(0, e.clientX - drag.current.dx), window.innerWidth - 120 * scale),
            y: Math.min(Math.max(0, e.clientY - drag.current.dy), window.innerHeight - 80 * scale),
        });
    };
    const onUp = () => { drag.current = null; };
    return (
        <div role="dialog" aria-label={label} ref={boxRef}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 1000, width, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: '0 0', userSelect: 'none', touchAction: 'none', cursor: 'grab', fontFamily: 'Arial, Helvetica, sans-serif' }}>
            <button type="button" onClick={onClose} aria-label="Close calculator" title="Close calculator"
                style={{ position: 'absolute', top: -10, right: -10, zIndex: 3, width: 26, height: 26, borderRadius: '50%', border: '2px solid white', background: '#ef4444', color: 'white', fontWeight: 800, cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,.4)', lineHeight: '20px', padding: 0 }}>×</button>
            {children}
            <style>{'@keyframes calcBlink{50%{opacity:0}} .calc-caret{animation:calcBlink 1s step-end infinite}'}</style>
        </div>
    );
}

/** Pressed-down state for a key button. */
export function usePress() {
    const [down, setDown] = useState(false);
    return {
        down,
        handlers: { onPointerDown: () => setDown(true), onPointerUp: () => setDown(false), onPointerLeave: () => setDown(false) },
    };
}

/* ---------- seven-segment digits for the navy model's answer line ---------- */
const SEG: Record<string, string> = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
    '-': 'g', ' ': '', E: 'afged', r: 'eg', o: 'cdeg',
};

function Digit({ ch, h, color, dot }: { ch: string; h: number; color: string; dot?: boolean }) {
    const w = h * 0.55, t = h * 0.11, sk = h * 0.09;
    const on = SEG[ch] ?? '';
    const ghost = 'none';
    const segs: Record<string, [number, number, number, number]> = {
        a: [t * 0.6, 0, w - t * 1.2, t], g: [t * 0.6, h / 2 - t / 2, w - t * 1.2, t], d: [t * 0.6, h - t, w - t * 1.2, t],
        f: [0, t * 0.6, t, h / 2 - t * 0.9], b: [w - t, t * 0.6, t, h / 2 - t * 0.9],
        e: [0, h / 2 + t * 0.3, t, h / 2 - t * 0.9], c: [w - t, h / 2 + t * 0.3, t, h / 2 - t * 0.9],
    };
    return (
        <svg width={w + sk + (dot ? t * 1.6 : t * 0.5)} height={h} style={{ display: 'inline-block', verticalAlign: 'bottom', overflow: 'visible' }}>
            <g transform={`translate(${sk},0) skewX(-6)`}>
                {Object.entries(segs).map(([k, [x, y, ww, hh]]) => (
                    <rect key={k} x={x} y={y} width={ww} height={hh} rx={t * 0.35} fill={on.includes(k) ? color : ghost} />
                ))}
                {dot && <rect x={w + t * 0.3} y={h - t} width={t} height={t} rx={t * 0.3} fill={color} />}
            </g>
        </svg>
    );
}

/** Small raised box, as the ° and ┘ marks look on the seven-segment line. */
function Mark({ kind, h, color }: { kind: '°' | '┘'; h: number; color: string }) {
    const t = h * 0.11;
    return (
        <svg width={h * 0.42} height={h} style={{ display: 'inline-block', verticalAlign: 'bottom' }}>
            {kind === '°'
                ? <rect x={t} y={t * 0.4} width={h * 0.24} height={h * 0.24} fill="none" stroke={color} strokeWidth={t * 0.8} />
                : <path d={`M${h * 0.32} ${h * 0.15} V${h * 0.92} H${t * 0.6}`} fill="none" stroke={color} strokeWidth={t * 0.9} />}
        </svg>
    );
}

/** A number written in seven-segment digits, with the decimal point between digits. */
export function SevenSeg({ text, h, color }: { text: string; h: number; color: string }) {
    const out: ReactNode[] = [];
    const chars = text.split('');
    for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        if (c === '.') continue;
        if (c === '°' || c === '┘' || c === '⌟') { out.push(<Mark key={i} kind={c === '°' ? '°' : '┘'} h={h} color={color} />); continue; }
        out.push(<Digit key={i} ch={c} h={h} color={color} dot={chars[i + 1] === '.'} />);
    }
    return <span style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'flex-end' }}>{out}</span>;
}

/** A fraction written one number over the other (natural display). */
export function StackFrac({ num, den, size, color }: { num: number | string; den: number | string; size: number; color: string }) {
    const bar: CSSProperties = { borderTop: `${Math.max(1.5, size * 0.08)}px solid ${color}`, width: '100%' };
    return (
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', fontSize: size, lineHeight: 1.05, margin: '0 2px' }}>
            <span style={{ padding: '0 3px' }}>{num}</span><span style={bar} /><span style={{ padding: '0 3px' }}>{den}</span>
        </span>
    );
}
