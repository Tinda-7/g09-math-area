import { MouseEvent, ReactNode } from 'react';

interface RulerProps {
    orientation?: 'horizontal' | 'vertical';
    onMouseDown: (e: MouseEvent<HTMLDivElement>) => void;
    onDoubleClick: () => void;
}

const Ruler = ({ orientation = 'horizontal', onMouseDown, onDoubleClick }: RulerProps) => {
    // scale = 8 matches CuboidSVG
    const scale = 8;
    const lengthCm = 15;
    const width = lengthCm * scale;
    const height = 45; // Slightly taller for labels below ticks

    const ticks: ReactNode[] = [];
    for (let i = 0; i <= lengthCm * 10; i++) {
        const x = i * (scale / 10);
        let tickHeight = 6;
        let showLabel = false;

        if (i % 10 === 0) {
            tickHeight = 18;
            showLabel = true;
        } else if (i % 5 === 0) {
            tickHeight = 12;
        }

        ticks.push(
            <g key={i}>
                <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={tickHeight}
                    stroke="#1e293b"
                    strokeWidth={i % 10 === 0 ? "1.2" : "0.8"}
                />
                {showLabel && (
                    <text
                        x={x}
                        y={tickHeight + 12}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="500"
                        fill="#1e293b"
                        fontFamily="Arial, sans-serif"
                    >
                        {i / 10}
                    </text>
                )}
            </g>
        );
    }

    const isVertical = orientation === 'vertical';
    const svgWidth = isVertical ? height : width + 10;
    const svgHeight = isVertical ? width + 10 : height;

    return (
        <div
            onMouseDown={onMouseDown}
            onDoubleClick={onDoubleClick}
            style={{
                cursor: 'grab',
                width: svgWidth,
                height: svgHeight,
                touchAction: 'none',
                userSelect: 'none'
            }}
            title="Double click to rotate"
        >
            <svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                <g transform={isVertical ? `translate(${height}, 5) rotate(90)` : 'translate(5, 0)'}>
                    {/* Background with color similar to image */}
                    <rect
                        x="-5"
                        y="0"
                        width={width + 10}
                        height={height}
                        fill="#f0e68c" // Khaki/Yellowish color
                        stroke="#94a3b8"
                        strokeWidth="1"
                    />
                    {/* Shadow effect at the bottom as seen in image */}
                    <rect
                        x="-5"
                        y={height - 4}
                        width={width + 10}
                        height="4"
                        fill="rgba(0,0,0,0.1)"
                    />
                    {ticks}
                </g>
            </svg>
        </div>
    );
};

export default Ruler;
