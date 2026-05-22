import React from 'react';

interface SectorSVGProps {
    radius: number;
    angle: number;
}

const SectorSVG: React.FC<SectorSVGProps> = ({ radius, angle }) => {
    const displayRadius = radius * 15;
    const centerX = 150;
    const centerY = 150;

    // Calculate end point of the arc
    const angleRad = (angle * Math.PI) / 180;
    const endX = centerX + displayRadius * Math.cos(angleRad);
    const endY = centerY - displayRadius * Math.sin(angleRad); // SVG y is down, so subtract for positive angle

    // Large arc flag for angles > 180
    const largeArcFlag = angle > 180 ? 1 : 0;

    // Path for the sector
    const d = [
        `M ${centerX} ${centerY}`,
        `L ${centerX + displayRadius} ${centerY}`,
        `A ${displayRadius} ${displayRadius} 0 ${largeArcFlag} 0 ${endX} ${endY}`,
        'Z'
    ].join(' ');

    return (
        <svg width="300" height="300" viewBox="0 0 300 300" className="drop-shadow-lg">
            <defs>
                <pattern id="grid-sector" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-sector)" />

            {/* Ghost Circle */}
            <circle
                cx={centerX}
                cy={centerY}
                r={displayRadius}
                fill="none"
                stroke="#cbd5e0"
                strokeWidth="1"
                strokeDasharray="4 4"
            />

            {/* Sector */}
            <path
                d={d}
                fill="rgba(66, 153, 225, 0.2)"
                stroke="#3182ce"
                strokeWidth="3"
            />

            {/* Angle Label */}
            <text
                x={centerX + 20}
                y={centerY - 10}
                fill="#2d3748"
                fontSize="12"
                fontWeight="bold"
            >
                θ = {angle}°
            </text>

            {/* Radius Label */}
            <text
                x={centerX + displayRadius / 2}
                y={centerY + 15}
                textAnchor="middle"
                fill="#2d3748"
                fontSize="14"
                fontWeight="bold"
            >
                r = {radius}
            </text>

            {/* Center Point */}
            <circle cx={centerX} cy={centerY} r="3" fill="#2d3748" />

            {/* Formula Label */}
            <text
                x={centerX}
                y={centerY + displayRadius + 25}
                textAnchor="middle"
                fill="#4a5568"
                fontSize="12"
                fontStyle="italic"
            >
                Area = (θ / 360) × π × r²
            </text>
        </svg>
    );
};

export default SectorSVG;
