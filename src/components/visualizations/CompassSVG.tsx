import React from 'react';

interface CompassSVGProps {
    radius: number; // The distance between the pin and the pencil points
    className?: string;
    style?: React.CSSProperties;
    pixelsPerCm?: number;
    rotation?: number; // Tilt angle in degrees, rotated around the pin tip
    onRotatePointerDown?: (e: React.PointerEvent<SVGGElement>) => void;
}

const CompassSVG: React.FC<CompassSVGProps> = ({ 
    radius, 
    className = '', 
    style, 
    pixelsPerCm = 30, 
    rotation = 0,
    onRotatePointerDown
}) => {
    // The radius is provided in 'cm' units (e.g., 5). We convert to pixels.
    const pixelRadius = radius * pixelsPerCm;
    
    // Physical dimensions of the compass parts
    const legLength = 200;
    
    // Ensure the radius doesn't exceed 2 * legLength (physically impossible)
    // We constrain it slightly less to keep it looking somewhat realistic
    const maxPixelRadius = legLength * 1.8; 
    const clampedRadius = Math.min(pixelRadius, maxPixelRadius);
    
    // Calculate the angle of the legs based on the radius
    // sin(theta) = (radius/2) / legLength
    const halfRadius = clampedRadius / 2;
    const angleRad = Math.asin(halfRadius / legLength);
    const angleDeg = (angleRad * 180) / Math.PI;
    
    // Calculate the height of the hinge from the points
    const height = Math.sqrt(legLength * legLength - halfRadius * halfRadius);
    
    // SVG viewBox bounds: 
    const svgWidth = Math.max(300, clampedRadius + 100);
    const svgHeight = legLength + 100; // Normal height
    
    // Center point of the SVG
    const centerX = svgWidth / 2;
    const topY = 50; // Back to reasonable topY

    return (
        <svg 
            width={svgWidth} 
            height={svgHeight} 
            viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
            className={`drop-shadow-xl ${className}`}
            style={{...style, pointerEvents: 'none', overflow: 'visible'}} // Let parent handle events mostly
        >
            <defs>
                <linearGradient id="metal" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="50%" stopColor="#f8fafc" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                </linearGradient>
                <linearGradient id="darkMetal" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#64748b" />
                    <stop offset="50%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="pencilWood" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="50%" stopColor="#fcd34d" />
                    <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
            </defs>

            <g transform={`rotate(${rotation}, ${centerX - halfRadius}, ${topY + height})`}>
                <g transform={`translate(${centerX}, ${topY})`}>
                    
                    {/* Left Leg (now Pencil, goes to the Right) */}
                    <g transform={`rotate(${-angleDeg})`}>
                        {/* Main Leg Body */}
                        <rect x="-8" y="0" width="16" height={legLength - 60} rx="0" fill="url(#metal)" stroke="#94a3b8" strokeWidth="1" />
                        
                        {/* Pencil Holder */}
                        <rect x="-12" y={legLength - 70} width="24" height="20" rx="0" fill="url(#darkMetal)" />
                        <circle cx="-12" cy={legLength - 60} r="4" fill="#333" /> {/* Screw */}

                        {/* Pencil */}
                        <g transform={`translate(0, ${legLength - 60})`}>
                            {/* Wood body */}
                            <path d="M -6 0 L 6 0 L 6 40 L -6 40 Z" fill="url(#pencilWood)" />
                            {/* Shaved wood part */}
                            <path d="M -6 40 L 6 40 L 2 55 L -2 55 Z" fill="#fef08a" />
                            {/* Lead tip */}
                            <path d="M -2 55 L 2 55 L 0 60 Z" fill="#333" />
                        </g>
                    </g>

                    {/* Right Leg (now Pin, goes to the Left) */}
                    <g transform={`rotate(${angleDeg})`}>
                        {/* Main Leg Body */}
                        <rect x="-8" y="0" width="16" height={legLength - 40} rx="0" fill="url(#metal)" stroke="#94a3b8" strokeWidth="1" />
                        {/* Metal Pin at bottom */}
                        <path d={`M -3 ${legLength - 40} L 3 ${legLength - 40} L 1 ${legLength} L -1 ${legLength} Z`} fill="url(#darkMetal)" />
                        <circle cx="0" cy={legLength} r="1" fill="#333" />
                    </g>

                    {/* Hinge Joint (Top) */}
                    <circle cx="0" cy="0" r="16" fill="url(#darkMetal)" stroke="#333" strokeWidth="2" />
                    <circle cx="0" cy="0" r="6" fill="#cbd5e1" />
                    
                    {/* Top Handle / Grip */}
                    <rect x="-6" y="-35" width="12" height="20" rx="0" fill="#333" />
                    <path d="M -6 -35 Q 0 -45 6 -35 Z" fill="#333" />
                    {/* Grip ridges */}
                    <line x1="-6" y1="-30" x2="6" y2="-30" stroke="#555" strokeWidth="1" />
                    <line x1="-6" y1="-25" x2="6" y2="-25" stroke="#555" strokeWidth="1" />
                    <line x1="-6" y1="-20" x2="6" y2="-20" stroke="#555" strokeWidth="1" />

                    {/* Free Rotation Handle (Orange Button) - Placed ON the hinge for a realistic look */}
                    {onRotatePointerDown && (
                        <g 
                            transform="translate(0, 0)"
                            onPointerDown={onRotatePointerDown}
                            style={{ cursor: 'alias', pointerEvents: 'auto', touchAction: 'none' }}
                        >
                            <circle r="18" fill="rgba(249,115,22,0.15)" />
                            <circle r="15" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
                            <text 
                                y={5} 
                                textAnchor="middle" 
                                fontSize="16" 
                                fill="white" 
                                fontWeight="bold" 
                                style={{ userSelect: 'none', pointerEvents: 'none', fontFamily: 'Arial, sans-serif' }}
                            >
                                ↻
                            </text>
                        </g>
                    )}
                </g>
            </g>
        </svg>
    );
};

export default CompassSVG;
