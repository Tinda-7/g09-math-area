// The Grade 8 Geometrical Construction protractor: a glassy 180° semicircle, radius 150 px,
// 0 on the left with the inner scale (180 − i) in grey, and a red centre dot to align with.

const R = 150;
const FONT = 'Roboto, Arial, sans-serif';

/** Middle grip (centre-relative): drag here to move; drag anywhere else to rotate about the centre. */
export const PROTRACTOR_GRIP = { halfWidth: 105, top: -95, bottom: 18 };

/** SVG box; the centre dot sits at (cx, cy) inside it. */
export const PROTRACTOR_BOX = { w: 2 * R + 4, h: R + 2 + PROTRACTOR_GRIP.bottom + 2, cx: R + 2, cy: R + 2 };

export default function ProtractorSVG() {
    const marks: React.ReactNode[] = [];
    for (let i = 0; i <= 180; i++) {
        const isMajor = i % 10 === 0;
        const isMid = i % 5 === 0 && !isMajor;
        const len = isMajor ? 15 : isMid ? 10 : 5;
        const a = ((-180 + i) * Math.PI) / 180; // i = 0 on the left, 180 on the right
        const at = (r: number) => ({ x: r * Math.cos(a), y: r * Math.sin(a) });
        const o = at(R), n = at(R - len);
        marks.push(<line key={`t${i}`} x1={o.x} y1={o.y} x2={n.x} y2={n.y} stroke="#0c4a6e" strokeWidth={isMajor ? 2 : 1} />);
        if (isMajor) {
            const t1 = at(R - 25), t2 = at(R - 40);
            marks.push(<text key={`o${i}`} x={t1.x} y={t1.y} textAnchor="middle" fontFamily={FONT} fontSize={12} fill="#075985">{i}</text>);
            marks.push(<text key={`i${i}`} x={t2.x} y={t2.y} textAnchor="middle" fontFamily={FONT} fontSize={10} fill="#94a3b8">{180 - i}</text>);
        }
    }
    const { w, h, cx, cy } = PROTRACTOR_BOX;
    return (
        <svg width={w} height={h} viewBox={`${-cx} ${-cy} ${w} ${h}`}
            style={{ display: 'block', overflow: 'visible', userSelect: 'none', pointerEvents: 'none', filter: 'drop-shadow(2px 2px 5px rgba(0,0,0,0.15))' }}>
            <path d={`M ${-R} 0 A ${R} ${R} 0 0 1 ${R} 0 Z`} fill="rgba(204,230,255,0.6)" stroke="#0284c7" strokeWidth={2}
                style={{ pointerEvents: 'visiblePainted' }} />
            {/* Invisible middle grip, as in Grade 8, so the move area also covers just below the baseline */}
            <rect x={-PROTRACTOR_GRIP.halfWidth} y={PROTRACTOR_GRIP.top} width={2 * PROTRACTOR_GRIP.halfWidth}
                height={PROTRACTOR_GRIP.bottom - PROTRACTOR_GRIP.top} fill="rgba(0,0,0,0.001)" style={{ pointerEvents: 'visiblePainted' }} />
            <circle r={4} fill="rgba(240,69,69,0.45)" />
            <g>{marks}</g>
        </svg>
    );
}
