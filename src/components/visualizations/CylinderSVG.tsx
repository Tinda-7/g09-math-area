import { Tag, type Known } from './Tag';
interface CylinderSVGProps {
    r: number;
    h: number;
    PX?: number;
    showLabels?: boolean;
    /** Correctly measured lengths to show on the tags. */
    known?: Known;
}

function CylinderSVG({ r, h, PX = 20, showLabels = true, known }: CylinderSVGProps) {
    const rPx = r * PX;
    const hPx = h * PX;
    
    // SVG padding
    const m = 40;
    const svgW = 2 * rPx + 2 * m;
    const svgH = hPx + rPx + 2 * m;

    const cx = rPx + m;
    const topY = m + rPx / 2;
    const bottomY = topY + hPx;

    const ry = rPx / 2;

    return (
        <svg width={svgW} height={svgH} style={{ display: 'block', overflow: 'visible' }}>
            {/* Background ellipse (dashed for hidden part) */}
            <ellipse cx={cx} cy={bottomY} rx={rPx} ry={ry} fill="none" stroke="#0d9488" strokeWidth={1} strokeDasharray="4,2" />
            
            {/* Body */}
            <rect x={cx - rPx} y={topY} width={2 * rPx} height={hPx} fill="#ccfbf1" fillOpacity={0.6} />
            <line x1={cx - rPx} y1={topY} x2={cx - rPx} y2={bottomY} stroke="#0d9488" strokeWidth={2} />
            <line x1={cx + rPx} y1={topY} x2={cx + rPx} y2={bottomY} stroke="#0d9488" strokeWidth={2} />

            {/* Top base */}
            <ellipse cx={cx} cy={topY} rx={rPx} ry={ry} fill="#99f6e4" stroke="#0d9488" strokeWidth={2} />
            
            {/* Front part of bottom base */}
            <path d={`M ${cx - rPx} ${bottomY} A ${rPx} ${ry} 0 0 0 ${cx + rPx} ${bottomY}`} fill="none" stroke="#0d9488" strokeWidth={2} />

            {showLabels && (
                <>
                    {/* Radius label indicator */}
                    <line x1={cx} y1={topY} x2={cx + rPx} y2={topY} stroke="#000" strokeWidth={1.5} strokeDasharray="2,2" />
                    <circle cx={cx} cy={topY} r={2} fill="#000" />
                    <Tag x={cx + rPx/2} y={topY - 12} w={40} bg="#0f172a" color="#fbbf24" name="r" value={known?.r} />

                    {/* Height label indicator */}
                    <line x1={cx + rPx + 15} y1={topY} x2={cx + rPx + 15} y2={bottomY} stroke="#000" strokeWidth={1.5} />
                    <Tag x={cx + rPx + 40} y={(topY + bottomY)/2 + 4} w={40} bg="#0f172a" color="#34d399" name="h" value={known?.h} />
                </>
            )}
        </svg>
    );
}

export default CylinderSVG;