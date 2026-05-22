import React from 'react';

interface RulerSVGProps {
    width?: number;
    height?: number;
    className?: string;
    onRotateMouseDown?: (e: React.MouseEvent<SVGGElement>) => void;
}

const RulerSVG: React.FC<RulerSVGProps> = ({ 
    width = 520, 
    height = 70, 
    className = '',
    onRotateMouseDown
}) => {
    // Spacing: 30 pixels per cm, so 3 pixels per mm.
    const ticks: React.ReactNode[] = [];

    // Draw MM tick marks (150 mm total for 15 cm)
    // 0 is at offset x = 15 px.
    const offset = 15;
    for (let mm = 0; mm <= 150; mm++) {
        const mx = offset + mm * 3;
        let tickH = 9;
        let sw = 1;
        let strokeColor = '#5d4037'; // brown for small ticks

        if (mm % 10 === 0) {
            tickH = 22;
            sw = 2;
            strokeColor = '#3e2723'; // deep brown for cm ticks
        } else if (mm % 5 === 0) {
            tickH = 15;
            sw = 1.5;
            strokeColor = '#3e2723'; // medium ticks
        }

        ticks.push(
            <line 
                key={`t-${mm}`} 
                x1={mx} 
                y1={0} 
                x2={mx} 
                y2={tickH} 
                stroke={strokeColor} 
                strokeWidth={sw} 
            />
        );

        // Render number for CM ticks
        if (mm % 10 === 0) {
            const cmValue = mm / 10;
            ticks.push(
                <text 
                    key={`num-${cmValue}`} 
                    x={mx} 
                    y={44} 
                    textAnchor="middle" 
                    fontSize="15" 
                    fill="#3e2723" 
                    fontWeight="bold" 
                    fontFamily="Arial, sans-serif"
                    style={{ userSelect: 'none' }}
                >
                    {cmValue}
                </text>
            );

            // CM label under 0 tick
            if (cmValue === 0) {
                ticks.push(
                    <text 
                        key="cm-label" 
                        x={mx} 
                        y={58} 
                        textAnchor="middle" 
                        fontSize="11" 
                        fill="#795548" 
                        fontWeight="bold" 
                        fontFamily="Arial, sans-serif"
                        style={{ userSelect: 'none' }}
                    >
                        cm
                    </text>
                );
            }
        }
    }

    return (
        <svg 
            width={width} 
            height={height} 
            viewBox={`0 0 ${width} ${height}`} 
            className={`drop-shadow-md ${className}`}
            style={{ display: 'block', overflow: 'visible' }}
        >
            {/* Wooden Ruler Body - rx=6 ry=6 for rounded corners, beige fill, dark brown outline */}
            <rect 
                x="0" 
                y="0" 
                width={width} 
                height={height} 
                fill="#fdf6e2" 
                rx="6" 
                ry="6" 
                stroke="#8b5a2b" 
                strokeWidth="2.5" 
            />
            
            {/* Top edge subtle highlight line */}
            <rect 
                x="0" 
                y="0" 
                width={width} 
                height="3" 
                fill="rgba(255,255,255,0.4)" 
                rx="3" 
            />

            {/* Bottom edge subtle shadow line */}
            <rect 
                x="0" 
                y={height - 4} 
                width={width} 
                height="4" 
                fill="rgba(139,90,43,0.1)" 
                rx="2" 
            />

            {/* Tick Marks & Text Group */}
            <g>
                {ticks}
            </g>

            {/* Rotation Handle (Circular Orange Grip) at the right end */}
            {onRotateMouseDown && (
                <g 
                    onMouseDown={onRotateMouseDown} 
                    style={{ cursor: 'alias' }}
                    className="hover:scale-105 transition-transform origin-center"
                >
                    {/* Outer glow/border ring */}
                    <circle 
                        cx={490} 
                        cy={35} 
                        r={21} 
                        fill="rgba(249,115,22,0.15)" 
                    />
                    {/* Orange circle */}
                    <circle 
                        cx={490} 
                        cy={35} 
                        r={17} 
                        fill="#f97316" 
                        stroke="#c2410c" 
                        strokeWidth="2" 
                    />
                    {/* Rotate symbol in center */}
                    <text 
                        x={490} 
                        y={41} 
                        textAnchor="middle" 
                        fontSize="17" 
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

export default RulerSVG;
