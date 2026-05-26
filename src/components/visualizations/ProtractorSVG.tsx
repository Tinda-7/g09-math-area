import React from 'react';

interface ProtractorSVGProps {
    width?: number;
    height?: number;
    onRotateMouseDown?: (e: React.MouseEvent) => void;
}

const ProtractorSVG: React.FC<ProtractorSVGProps> = ({
    width = 340,
    height = 185,
    onRotateMouseDown
}) => {
    const cx = width / 2;          // center X of the baseline
    const cy = height - 12;        // center Y sits near the bottom
    const outerR = 155;            // outer edge radius
    const innerR = outerR - 8;     // just inside the rim
    const tickOuterR = innerR - 2; // ticks start here
    const labelOuterR = outerR - 28; // outer number ring
    const labelInnerR = outerR - 44; // inner number ring

    const ticks: React.ReactNode[] = [];

    // Generate ticks from 0° to 180°
    for (let deg = 0; deg <= 180; deg += 1) {
        // SVG angle: 0° is at the right (3 o'clock). We want 0° at the right of the baseline.
        // So angle in SVG = 180 - deg (to go counter-clockwise from right to left)
        const svgDeg = 180 - deg;
        const rad = (svgDeg * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        let tickLen = 5;
        let strokeColor = 'rgba(0, 120, 140, 0.5)';
        let strokeW = 0.6;

        if (deg % 10 === 0) {
            tickLen = 14;
            strokeColor = 'rgba(0, 100, 120, 0.9)';
            strokeW = 1.3;
        } else if (deg % 5 === 0) {
            tickLen = 9;
            strokeColor = 'rgba(0, 110, 130, 0.7)';
            strokeW = 0.9;
        }

        const x1 = cx + tickOuterR * cos;
        const y1 = cy - tickOuterR * sin;
        const x2 = cx + (tickOuterR - tickLen) * cos;
        const y2 = cy - (tickOuterR - tickLen) * sin;

        ticks.push(
            <line key={`t-${deg}`} x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={strokeColor} strokeWidth={strokeW} />
        );

        // Outer labels every 10° (reads 0→180 from right to left, the "outer" scale)
        if (deg % 10 === 0) {
            const lx = cx + labelOuterR * cos;
            const ly = cy - labelOuterR * sin;
            ticks.push(
                <text key={`lo-${deg}`} x={lx} y={ly + 3.5}
                    textAnchor="middle" fontSize="9" fontWeight="700"
                    fill="#006878" fontFamily="Arial, sans-serif"
                    style={{ userSelect: 'none' }}>
                    {deg}
                </text>
            );

            // Inner labels (reads 180→0 from right to left, the "inner" scale)
            const innerDeg = 180 - deg;
            const ilx = cx + labelInnerR * cos;
            const ily = cy - labelInnerR * sin;
            ticks.push(
                <text key={`li-${deg}`} x={ilx} y={ily + 3}
                    textAnchor="middle" fontSize="7.5" fontWeight="600"
                    fill="#0097a7" fontFamily="Arial, sans-serif"
                    style={{ userSelect: 'none' }}>
                    {innerDeg}
                </text>
            );
        }
    }

    // Build the semi-circle arc path for the body
    const bodyPath = `
        M ${cx - outerR} ${cy}
        A ${outerR} ${outerR} 0 0 1 ${cx + outerR} ${cy}
        L ${cx + innerR} ${cy}
        A ${innerR} ${innerR} 0 0 0 ${cx - innerR} ${cy}
        Z
    `;

    // Inner decorative ring
    const decoR1 = outerR - 52;
    const decoR2 = outerR - 60;

    return (
        <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{ display: 'block', overflow: 'visible' }}
        >
            {/* Semi-transparent plastic body fill */}
            <path
                d={`M ${cx - outerR} ${cy} A ${outerR} ${outerR} 0 0 1 ${cx + outerR} ${cy} Z`}
                fill="rgba(180, 225, 235, 0.55)"
            />



            {/* Inner decorative arcs */}
            <path
                d={`M ${cx - decoR1} ${cy} A ${decoR1} ${decoR1} 0 0 1 ${cx + decoR1} ${cy}`}
                fill="none" stroke="rgba(0, 140, 160, 0.15)" strokeWidth="1"
            />
            <path
                d={`M ${cx - decoR2} ${cy} A ${decoR2} ${decoR2} 0 0 1 ${cx + decoR2} ${cy}`}
                fill="none" stroke="rgba(0, 140, 160, 0.12)" strokeWidth="0.8"
            />

            {/* Baseline */}
            <line x1={cx - outerR} y1={cy} x2={cx + outerR} y2={cy}
                stroke="#006878" strokeWidth="1.5" />

            {/* All tick marks and labels */}
            <g>{ticks}</g>

            {/* Center crosshair lines */}
            <line x1={cx - 14} y1={cy} x2={cx + 14} y2={cy}
                stroke="#006878" strokeWidth="0.8" />
            <line x1={cx} y1={cy - 14} x2={cx} y2={cy + 2}
                stroke="#006878" strokeWidth="0.8" />

            {/* Rotation Handle (Circular Orange Grip) - Positioned ON the plastic body for a realistic look */}
            {onRotateMouseDown && (
                <g 
                    transform={`translate(${cx}, ${cy - outerR + 30})`}
                    onMouseDown={onRotateMouseDown} 
                    style={{ cursor: 'alias', pointerEvents: 'auto' }}
                >
                    {/* Outer glow/border ring */}
                    <circle r="19" fill="rgba(249,115,22,0.15)" />
                    {/* Orange circle */}
                    <circle r="15" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
                    {/* Rotate symbol in center */}
                    <text 
                        y={5}
                        textAnchor="middle" 
                        fontSize="15" 
                        fill="white" 
                        fontWeight="bold" 
                        style={{ userSelect: 'none', pointerEvents: 'none', fontFamily: 'Arial, sans-serif' }}
                    >
                        ↻
                    </text>
                </g>
            )}
        </svg>
    );
};

export default ProtractorSVG;
