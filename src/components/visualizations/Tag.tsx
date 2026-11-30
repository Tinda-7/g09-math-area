/** Dimension tag on a solid ("L = ?"), centred on (x, baseline y); widens to fit a measured value. */
export function Tag({ x, y, w, bg, color, name, value }: {
    x: number; y: number; w: number; bg: string; color: string; name: string;
    /** The measured length once the learner has entered it correctly. */
    value?: number;
}) {
    const text = value === undefined ? `${name} = ?` : `${name} = ${+value.toFixed(1)} cm`;
    const width = Math.max(w, text.length * 6 + 10);
    return (
        <>
            <rect x={x - width / 2} y={y - 12} width={width} height={18} rx={0} fill={bg} />
            <text x={x} y={y} textAnchor="middle" fontSize="10" fontWeight="bold" fill={color}>{text}</text>
        </>
    );
}

/** Measured values to show on a solid's tags, keyed by tag name. */
export type Known = Partial<Record<string, number>>;
