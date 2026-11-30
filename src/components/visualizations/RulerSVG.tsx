import { PX_PER_CM, RULER_CM, RULER_H, RULER_HANDLE, RULER_W, RULER_ZERO_X } from '../instruments/geometry';

const FONT = 'Roboto, Arial, sans-serif';

/**
 * The Grade 8 Geometrical Construction ruler, drawn in SVG at this lab's scale (30 px per cm).
 * Ticks hang from the top edge, which is the measuring edge; the brown circle is the rotate handle.
 */
export default function RulerSVG() {
    const marks: React.ReactNode[] = [];
    for (let i = 0; i <= RULER_CM * 10; i++) {
        const x = RULER_ZERO_X + (i * PX_PER_CM) / 10;
        const isCm = i % 10 === 0;
        const isHalfCm = i % 5 === 0 && !isCm;
        marks.push(
            <line key={`t${i}`} x1={x} y1={0} x2={x} y2={isCm ? 15 : isHalfCm ? 10 : 6}
                stroke="#92400e" strokeWidth={isCm ? 2.5 : isHalfCm ? 1.5 : 0.8} />
        );
        if (isCm) {
            marks.push(
                <text key={`n${i}`} x={x} y={35} textAnchor="middle" fontFamily={FONT} fontWeight="bold"
                    fontSize={16} fill="#78350f">{i / 10}</text>
            );
        }
    }

    return (
        <svg width={RULER_W} height={RULER_H} viewBox={`0 0 ${RULER_W} ${RULER_H}`}
            style={{ display: 'block', overflow: 'visible', userSelect: 'none', filter: 'drop-shadow(2px 2px 5px rgba(0,0,0,0.2))' }}>
            <rect x={0} y={0} width={RULER_W} height={RULER_H} rx={4}
                fill="#fef3c7" stroke="#d97706" strokeWidth={1} opacity={0.9} />
            <g>{marks}</g>
            <text x={10} y={46} textAnchor="middle" fontFamily={FONT} fontWeight="bold" fontSize={12} fill="#78350f">cm</text>
            <circle cx={RULER_HANDLE.x} cy={RULER_HANDLE.y} r={RULER_HANDLE.r}
                fill="#b45309" stroke="#78350f" strokeWidth={1} opacity={0.8} style={{ cursor: 'alias' }} />
        </svg>
    );
}
