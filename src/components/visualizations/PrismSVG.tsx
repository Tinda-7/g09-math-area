interface PrismSVGProps {
    b: number; // base of triangle
    h: number; // height of triangle
    l: number; // length of prism
    PX?: number;
    showLabels?: boolean;
}

function PrismSVG({ b, h, l, PX = 20, showLabels = true }: PrismSVGProps) {
    const bPx = b * PX;
    const hPx = h * PX;
    const lPx = l * PX;

    // Perspective offset
    const angle = Math.PI / 6;
    const dx = lPx * Math.cos(angle);
    const dy = lPx * Math.sin(angle);
    
    const m = 40;
    const svgW = bPx + dx + 2 * m;
    const svgH = hPx + dy + 2 * m;

    // Front Triangle
    const f1: [number, number] = [m, m + hPx];
    const f2: [number, number] = [m + bPx, m + hPx];
    const f3: [number, number] = [m + bPx / 2, m];

    // Back Triangle
    const b1: [number, number] = [m + dx, m + hPx - dy];
    const b2: [number, number] = [m + bPx + dx, m + hPx - dy];
    const b3: [number, number] = [m + bPx / 2 + dx, m - dy];

    const pts = (arr: [number, number][]) => arr.map(p => p.join(',')).join(' ');

    return (
        <svg width={svgW} height={svgH} style={{ display: 'block', overflow: 'visible' }}>
            {/* Back edges (dashed) */}
            <line x1={b1[0]} y1={b1[1]} x2={b2[0]} y2={b2[1]} stroke="#rose-600" strokeWidth={1} strokeDasharray="4,2" />
            <line x1={b1[0]} y1={b1[1]} x2={b3[0]} y2={b3[1]} stroke="#rose-600" strokeWidth={1} strokeDasharray="4,2" />
            <line x1={f1[0]} y1={f1[1]} x2={b1[0]} y2={b1[1]} stroke="#rose-600" strokeWidth={1} strokeDasharray="4,2" />

            {/* Faces */}
            <polygon points={pts([f2, f3, b3, b2])} fill="#fda4af" fillOpacity={0.6} stroke="#e11d48" strokeWidth={1.5} />
            <polygon points={pts([f1, f2, b2, b1])} fill="#fb7185" fillOpacity={0.4} stroke="#e11d48" strokeWidth={1.5} />
            <polygon points={pts([f1, f2, f3])} fill="#fff1f2" fillOpacity={0.9} stroke="#e11d48" strokeWidth={2} />

            {showLabels && (
                <>
                    {/* Base label */}
                    <rect x={m + bPx/2 - 20} y={m + hPx + 5} width={40} height={18} rx={0} fill="#0f172a" />
                    <text x={m + bPx/2} y={m + hPx + 17} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fbbf24">b = ?</text>

                    {/* Height label */}
                    <line x1={m + bPx/2} y1={m} x2={m + bPx/2} y2={m + hPx} stroke="#000" strokeWidth={1} strokeDasharray="2,2" />
                    <rect x={m + bPx/2 - 35} y={m + hPx/2 - 9} width={30} height={18} rx={0} fill="#0f172a" />
                    <text x={m + bPx/2 - 20} y={m + hPx/2 + 4} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#34d399">h = ?</text>

                    {/* Length label */}
                    <rect x={m + bPx + dx/2 - 20} y={m + hPx - dy/2 + 10} width={40} height={18} rx={0} fill="#0f172a" />
                    <text x={m + bPx + dx/2} y={m + hPx - dy/2 + 22} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#93c5fd">L = ?</text>

                    {/* Slant side label */}
                    <rect x={m + bPx/4 - 20} y={m + hPx/2 - 9} width={30} height={18} rx={0} fill="#0f172a" />
                    <text x={m + bPx/4 - 5} y={m + hPx/2 + 4} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fb7185">s = ?</text>
                </>
            )}
        </svg>
    );
}

export default PrismSVG;
