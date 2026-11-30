import { Tag, type Known } from './Tag';
interface CuboidSVGProps {
    l: number;
    w: number;
    h: number;
    PX?: number;
    showLabels?: boolean;
    /** Correctly measured lengths to show on the tags. */
    known?: Known;
}

function CuboidSVG({ l, w, h, PX = 20, showLabels = true, known }: CuboidSVGProps) {
    const lPx = l * PX;
    const hPx = h * PX;
    const wPx = w * PX;
    const angle = Math.PI / 6;
    const dx = wPx * Math.cos(angle);
    const dy = wPx * Math.sin(angle);
    const m = 40;

    const svgW = lPx + dx + 2 * m;
    const svgH = hPx + dy + 2 * m;

    const fTL: [number, number] = [dx + m, dy + m];
    const fTR: [number, number] = [dx + m + lPx, dy + m];
    const fBR: [number, number] = [dx + m + lPx, dy + m + hPx];
    const fBL: [number, number] = [dx + m, dy + m + hPx];

    const bTL: [number, number] = [dx + m + dx, m];
    const bTR: [number, number] = [dx + m + lPx + dx, m];
    const bBR: [number, number] = [dx + m + lPx + dx, m + hPx];
    const bBL: [number, number] = [dx + m + dx, m + hPx];

    const pts = (arr: [number, number][]) => arr.map(p => p.join(',')).join(' ');

    return (
        <svg width={svgW} height={svgH} style={{ display: 'block', overflow: 'visible' }}>
            {/* Hidden edges */}
            <line x1={fBL[0]} y1={fBL[1]} x2={bBL[0]} y2={bBL[1]} stroke="#334155" strokeWidth={1} strokeDasharray="4,3" />
            <line x1={bBL[0]} y1={bBL[1]} x2={bTL[0]} y2={bTL[1]} stroke="#334155" strokeWidth={1} strokeDasharray="4,3" />
            <line x1={bBL[0]} y1={bBL[1]} x2={bBR[0]} y2={bBR[1]} stroke="#334155" strokeWidth={1} strokeDasharray="4,3" />

            {/* Top face */}
            <polygon points={pts([fTL, fTR, bTR, bTL])} fill="#cbd5e1" fillOpacity={0.6} stroke="#334155" strokeWidth={1.5} />
            {/* Right face */}
            <polygon points={pts([fTR, fBR, bBR, bTR])} fill="#94a3b8" fillOpacity={0.7} stroke="#334155" strokeWidth={1.5} />
            {/* Front face */}
            <polygon points={pts([fTL, fTR, fBR, fBL])} fill="#f1f5f9" fillOpacity={0.9} stroke="#334155" strokeWidth={2} />

            {showLabels && (
                <>
                    {/* L indicator */}
                    <Tag x={(fBL[0] + fBR[0])/2} y={fBL[1] + 17} w={40} bg="#0f172a" color="#fbbf24" name="L" value={known?.L} />
                    
                    {/* H indicator */}
                    <Tag x={fTL[0] - 25} y={(fTL[1] + fBL[1])/2 + 4} w={40} bg="#0f172a" color="#34d399" name="H" value={known?.H} />

                    {/* W indicator */}
                    <Tag x={(fBR[0] + bBR[0])/2 + 25} y={(fBR[1] + bBR[1])/2 + 4} w={40} bg="#1e3a8a" color="#93c5fd" name="W" value={known?.W} />
                </>
            )}
        </svg>
    );
}

export default CuboidSVG;