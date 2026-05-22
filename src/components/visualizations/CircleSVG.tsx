import React from 'react';

interface CircleSVGProps {
    radius: number;
}

const CircleSVG: React.FC<CircleSVGProps> = ({ radius }) => {
    // Scale the radius for display
    const displayRadius = radius * 15;
    const centerX = 150;
    const centerY = 150;

    return (
        <svg width="300" height="300" viewBox="0 0 300 300" className="drop-shadow-lg">
            {/* Grid Lines */}
            <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {/* Circle */}
            <circle
                cx={centerX}
                cy={centerY}
                r={displayRadius}
                fill="rgba(56, 178, 172, 0.2)"
                stroke="#38b2ac"
                strokeWidth="3"
                strokeDasharray="4 2"
            />

            {/* Radius Line */}
            <line
                x1={centerX}
                y1={centerY}
                x2={centerX + displayRadius}
                y2={centerY}
                stroke="#2d3748"
                strokeWidth="2"
            />

            {/* Center Point */}
            <circle cx={centerX} cy={centerY} r="3" fill="#2d3748" />

            {/* Label for Radius */}
            <text
                x={centerX + displayRadius / 2}
                y={centerY - 10}
                textAnchor="middle"
                fill="#2d3748"
                fontSize="14"
                fontWeight="bold"
            >
                r = {radius}
            </text>

            {/* Area Label */}
            <text
                x={centerX}
                y={centerY + displayRadius + 25}
                textAnchor="middle"
                fill="#4a5568"
                fontSize="12"
                fontStyle="italic"
            >
                Area = π × r²
            </text>
        </svg>
    );
};

export default CircleSVG;
