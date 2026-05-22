import { useState, useEffect } from 'react';
import { CommonProps } from '../types';

interface NodeConcept {
    id: string;
    label: string;
    color: string;
    desc: string;
}

function ConnectingConcepts({ markDone, navBtn }: CommonProps) {
    useEffect(() => {
        markDone('connecting');
    }, [markDone]);

    const [activeNode, setActiveNode] = useState<string | null>(null);

    const nodes: NodeConcept[] = [
        {
            id: 'units',
            label: 'Units',
            color: '#0d7377',
            desc: 'cm³, mL, L, m³ — the building blocks of measurement. 1 cm³ = 1 mL. 1 L = 1 000 mL. 1 m³ = 1 000 L.'
        },
        {
            id: 'conv',
            label: 'Conversions',
            color: '#1b6ca8',
            desc: 'Multiply or divide by powers of 10 to move between units. mL ↔ L (×1000), cm³ ↔ L (×1000), L ↔ m³ (×1000).'
        },
        {
            id: 'formula',
            label: 'Volume Formula',
            color: '#0f4c75',
            desc: 'Volume = Length × Width × Height. Always multiply all three dimensions. Units are always cubed (cm³, m³).'
        },
        {
            id: 'capacity',
            label: 'Capacity',
            color: '#145a6e',
            desc: 'The maximum amount a container can hold. Measured in mL or L. A full container\'s capacity equals its volume.'
        },
        {
            id: 'real',
            label: 'Real World',
            color: '#1a7a5c',
            desc: 'Tanks, pools, boxes, bottles — volume and capacity appear in engineering, cooking, shipping, and daily life.'
        },
    ];

    const edges: string[][] = [
        ['units', 'conv'],
        ['conv', 'formula'],
        ['formula', 'capacity'],
        ['capacity', 'real'],
        ['units', 'formula']
    ];

    const positions: Record<string, [number, number]> = {
        units: [60, 60],
        conv: [220, 60],
        formula: [380, 60],
        capacity: [540, 60],
        real: [700, 60]
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-1">Connecting Concepts</h2>
            <p className="text-gray-500 text-sm mb-5">
                Click each node to explore how volume and capacity concepts link together.
            </p>

            {/* Flowchart */}
            <div className="bg-slate-50 rounded-none p-5 border border-slate-200 overflow-x-auto">
                <svg viewBox="0 0 820 130" style={{ width: '100%', minWidth: '600px', height: 'auto' }}>
                    {/* Edges */}
                    {edges.map(([a, b], i) => {
                        const p1 = positions[a], p2 = positions[b];
                        return (
                            <line
                                key={i}
                                x1={p1[0] + 55}
                                y1={p1[1] + 22}
                                x2={p2[0]}
                                y2={p2[1] + 22}
                                stroke="#94a3b8"
                                strokeWidth="2"
                                strokeDasharray="4 3"
                            />
                        );
                    })}
                    {/* Nodes */}
                    {nodes.map(n => {
                        const [x, y] = positions[n.id];
                        return (
                            <g
                                key={n.id}
                                onClick={() => setActiveNode(activeNode === n.id ? null : n.id)}
                                style={{ cursor: 'pointer' }}
                            >
                                <rect
                                    x={x}
                                    y={y}
                                    width={110}
                                    height={44}
                                    rx="0"
                                    fill={activeNode === n.id ? n.color : '#fff'}
                                    stroke={n.color}
                                    strokeWidth="2.5"
                                    filter="drop-shadow(0 2px 4px rgba(0,0,0,0.1))"
                                />
                                <text
                                    x={x + 55}
                                    y={y + 26}
                                    textAnchor="middle"
                                    fontSize="12"
                                    fontWeight="600"
                                    fill={activeNode === n.id ? '#fff' : n.color}
                                >
                                    {n.label}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>

            {/* Detail panel */}
            <div
                className={`mt-4 rounded-none p-4 border transition-all ${activeNode ? 'bg-teal-50 border-teal-200' : 'bg-slate-50 border-slate-200'
                    }`}
                style={{ minHeight: '80px' }}
            >
                {activeNode ? (
                    <>
                        <p className="text-sm font-bold text-teal-800">
                            {nodes.find(n => n.id === activeNode)?.label}
                        </p>
                        <p className="text-sm text-teal-700 mt-1">
                            {nodes.find(n => n.id === activeNode)?.desc}
                        </p>
                    </>
                ) : (
                    <p className="text-sm text-gray-400 italic">
                        Click a node above to see its details.
                    </p>
                )}
            </div>

            {/* Summary table */}
            <div className="mt-5 reveal reveal-d4">
                <p className="text-xs font-semibold text-gray-600 mb-2">Quick Summary</p>
                <table className="w-full text-xs">
                    <thead>
                        <tr className="bg-teal-50">
                            <th className="text-left p-2 text-teal-800 font-semibold">Concept</th>
                            <th className="text-left p-2 text-teal-800 font-semibold">Key Fact</th>
                        </tr>
                    </thead>
                    <tbody>
                        {[
                            ['Volume', 'Space occupied by a solid — measured in cm³ or m³'],
                            ['Capacity', 'Max a container can hold — measured in mL or L'],
                            ['1 cm³', '= 1 mL'],
                            ['1 L', '= 1 000 mL = 1 000 cm³'],
                            ['1 m³', '= 1 000 L = 1 000 000 cm³'],
                            ['Cuboid Volume', '= Length × Width × Height'],
                        ].map(([k, v], i) => (
                            <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                <td className="p-2 font-semibold text-teal-700">{k}</td>
                                <td className="p-2 text-gray-600">{v}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {navBtn}
        </div>
    );
}

export default ConnectingConcepts;