import { useState, useRef, useEffect, useCallback } from 'react';
import { CommonProps } from '../types';
import RulerSVG from './visualizations/RulerSVG';

// ── Ruler SVG: 300px = 15cm (20px/cm, 0 at left edge) ─────────────────────
// RulerSVG imported from visualizations

// ── Cylinder drawn at exact ruler scale: 20px/cm ───────────────────────────
function InlineCylinder({ r, h }: { r: number; h: number }) {
    const PX = 30;
    const rPx = r * PX;
    const hPx = h * PX;
    const eH = Math.max(8, rPx * 0.35);
    const m = 52;
    const svgW = rPx * 2 + m * 2;
    const svgH = hPx + eH * 2 + m * 2 + 20;
    const topEllipseY = m + eH;
    const botEllipseY = m + eH + hPx;
    const cx = m + rPx;

    return (
        <svg width={svgW} height={svgH} style={{ display: 'block', overflow: 'visible' }}>
            <rect x={m} y={topEllipseY} width={rPx * 2} height={hPx}
                fill="#5eead4" fillOpacity={0.55} />
            <ellipse cx={cx} cy={botEllipseY} rx={rPx} ry={eH}
                fill="#0d9488" fillOpacity={0.6} stroke="#0f766e" strokeWidth={2} />
            <line x1={m} y1={topEllipseY} x2={m} y2={botEllipseY}
                stroke="#0f766e" strokeWidth={2} />
            <line x1={m + rPx * 2} y1={topEllipseY} x2={m + rPx * 2} y2={botEllipseY}
                stroke="#0f766e" strokeWidth={2} />
            <ellipse cx={cx} cy={topEllipseY} rx={rPx} ry={eH}
                fill="#99f6e4" fillOpacity={0.85} stroke="#0f766e" strokeWidth={2} />

            {/* Radius label */}
            <line x1={cx} y1={topEllipseY} x2={cx + rPx} y2={topEllipseY}
                stroke="#d97706" strokeWidth={2} strokeDasharray="4,3" />
            <circle cx={cx} cy={topEllipseY} r={3} fill="#d97706" />
            <line x1={cx + rPx} y1={topEllipseY - 6} x2={cx + rPx} y2={topEllipseY + 6}
                stroke="#d97706" strokeWidth={2} />
            <rect x={cx + rPx / 2 - 26} y={topEllipseY - 24} width={52} height={18} rx={0}
                fill="#0f172a" />
            <text x={cx + rPx / 2} y={topEllipseY - 11} textAnchor="middle"
                fontSize="11" fontWeight="bold" fill="#fbbf24" fontFamily="Arial">r = ? cm</text>

            {/* Height label */}
            <line x1={m + rPx * 2 + 10} y1={topEllipseY} x2={m + rPx * 2 + 10} y2={botEllipseY}
                stroke="#059669" strokeWidth={1.5} />
            <line x1={m + rPx * 2 + 6} y1={topEllipseY} x2={m + rPx * 2 + 14} y2={topEllipseY}
                stroke="#059669" strokeWidth={1.5} />
            <line x1={m + rPx * 2 + 6} y1={botEllipseY} x2={m + rPx * 2 + 14} y2={botEllipseY}
                stroke="#059669" strokeWidth={1.5} />
            <rect x={m + rPx * 2 + 16} y={(topEllipseY + botEllipseY) / 2 - 10} width={54} height={18} rx={0}
                fill="#0f172a" />
            <text x={m + rPx * 2 + 43} y={(topEllipseY + botEllipseY) / 2 + 4} textAnchor="middle"
                fontSize="11" fontWeight="bold" fill="#34d399" fontFamily="Arial">h = ? cm</text>
        </svg>
    );
}

interface Challenge {
    label: string;
    r: number;
    h: number;
    done: boolean;
}

// ── Draggable wrapper with clamping ────────────────────────────────────────
interface DraggableProps {
    pos: { x: number; y: number };
    onPosChange: (p: { x: number; y: number }) => void;
    zIndex?: number;
    children: React.ReactNode;
    getContainer: () => HTMLDivElement | null;
    fullContainment?: boolean;
    style?: React.CSSProperties;
}

function Draggable({ pos, onPosChange, zIndex = 40, children, getContainer, fullContainment = true, style }: DraggableProps) {
    const [dragging, setDragging] = useState(false);
    const offset = useRef({ x: 0, y: 0 });
    const selfRef = useRef<HTMLDivElement>(null);

    const onMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        const container = getContainer();
        if (!container || !selfRef.current) return;
        const sr = selfRef.current.getBoundingClientRect();
        offset.current = {
            x: e.clientX - sr.left,
            y: e.clientY - sr.top,
        };
        setDragging(true);
    };

    const onMouseMove = useCallback((e: globalThis.MouseEvent) => {
        if (!dragging) return;
        const container = getContainer();
        if (!container || !selfRef.current) return;

        const cr = container.getBoundingClientRect();
        const sr = selfRef.current.getBoundingClientRect();

        const targetLeft = e.clientX - offset.current.x;
        const targetTop = e.clientY - offset.current.y;

        let dx = targetLeft - sr.left;
        let dy = targetTop - sr.top;

        if (fullContainment) {
            const newLeft = sr.left + dx;
            const newRight = sr.right + dx;
            const newTop = sr.top + dy;
            const newBottom = sr.bottom + dy;

            if (newLeft < cr.left) dx += cr.left - newLeft;
            else if (newRight > cr.right && sr.width <= cr.width) dx -= newRight - cr.right;

            if (newTop < cr.top) dy += cr.top - newTop;
            else if (newBottom > cr.bottom && sr.height <= cr.height) dy -= newBottom - cr.bottom;
        }

        onPosChange({ x: pos.x + dx, y: pos.y + dy });
    }, [dragging, pos.x, pos.y, onPosChange, getContainer, fullContainment]);

    const onMouseUp = useCallback(() => setDragging(false), []);

    useEffect(() => {
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, [onMouseMove, onMouseUp]);

    useEffect(() => {
        if (!fullContainment || dragging) return;
        const container = getContainer();
        if (!container || !selfRef.current) return;

        const cr = container.getBoundingClientRect();
        const sr = selfRef.current.getBoundingClientRect();

        let dx = 0;
        let dy = 0;

        if (sr.left < cr.left) dx = cr.left - sr.left;
        else if (sr.right > cr.right && sr.width <= cr.width) dx = cr.right - sr.right;

        if (sr.top < cr.top) dy = cr.top - sr.top;
        else if (sr.bottom > cr.bottom && sr.height <= cr.height) dy = cr.bottom - sr.bottom;

        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            onPosChange({ x: pos.x + dx, y: pos.y + dy });
        }
    });

    return (
        <div
            ref={selfRef}
            onMouseDown={onMouseDown}
            className="absolute"
            style={{
                left: pos.x,
                top: pos.y,
                zIndex,
                cursor: dragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                ...style
            }}
        >
            {children}
        </div>
    );
}

function EstimatingCapacity({ markDone, navBtn }: CommonProps) {
    const [radius, setRadius] = useState(5);
    const [height, setHeight] = useState(10);

    const [inputR, setInputR] = useState('');
    const [inputH, setInputH] = useState('');
    const [userCapacity, setUserCapacity] = useState('');
    const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

    const [challenges, setChallenges] = useState<Challenge[]>([
        { label: 'Small Cup', r: 3, h: 8, done: false },
        { label: 'Water Bottle', r: 4, h: 15, done: false },
        { label: 'Large Tank', r: 10, h: 12, done: false },
    ]);
    const [activeCh, setActiveCh] = useState<number | null>(null);

    const dims = activeCh !== null ? challenges[activeCh] : { r: radius, h: height };
    const actualCapacity = Math.round(Math.PI * dims.r * dims.r * dims.h);

    const [rulerPos, setRulerPos] = useState({ x: 100, y: 450 });
    const [cylPos, setCylPos] = useState({ x: 50, y: 50 });
    const [rulerAngle, setRulerAngle] = useState(0);

    const handleResetLayout = () => {
        setRulerPos({ x: 100, y: 450 });
        setRulerAngle(0);
        setCylPos({ x: 50, y: 50 });
    };

    const rotateDrag = useRef<{ active: boolean; angleOffset: number }>(
        { active: false, angleOffset: 0 }
    );
    const workspaceRef = useRef<HTMLDivElement>(null);
    const getContainer = useCallback(() => workspaceRef.current, []);

    const resetInputs = () => {
        setInputR(''); setInputH(''); setUserCapacity(''); setFeedback(null);
    };

    // ── Ruler rotation ──────────────────────────────────────────────────────
    const handleRotateMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        const container = workspaceRef.current;
        if (!container) return;
        const r = container.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - rulerPos.y,
            e.clientX - r.left - rulerPos.x
        ) * (180 / Math.PI);
        rotateDrag.current = { active: true, angleOffset: rulerAngle - mouseAngle };
    };

    const handleRotateMouseMove = useCallback((e: globalThis.MouseEvent) => {
        if (!rotateDrag.current.active) return;
        const container = workspaceRef.current;
        if (!container) return;
        const r = container.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - rulerPos.y,
            e.clientX - r.left - rulerPos.x
        ) * (180 / Math.PI);
        setRulerAngle(mouseAngle + rotateDrag.current.angleOffset);
    }, [rulerPos.x, rulerPos.y, rulerAngle]);

    const handleRotateMouseUp = useCallback(() => {
        rotateDrag.current.active = false;
    }, []);

    useEffect(() => {
        window.addEventListener('mousemove', handleRotateMouseMove);
        window.addEventListener('mouseup', handleRotateMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleRotateMouseMove);
            window.removeEventListener('mouseup', handleRotateMouseUp);
        };
    }, [handleRotateMouseMove, handleRotateMouseUp]);

    // ── Answer check ────────────────────────────────────────────────────────
    const checkAnswer = () => {
        const measuredR = Number(inputR);
        const measuredH = Number(inputH);
        const isMeasurementsCorrect =
            Math.abs(measuredR - dims.r) <= 0.5 &&
            Math.abs(measuredH - dims.h) <= 0.5;
        const expectedVol = Math.round(Math.PI * measuredR * measuredR * measuredH);
        const isVolCorrect = Math.abs(Number(userCapacity) - expectedVol) <= 2;

        if (isMeasurementsCorrect && isVolCorrect) {
            setFeedback('correct');
            if (activeCh !== null) {
                const updated = challenges.map((c, i) =>
                    i === activeCh ? { ...c, done: true } : c
                );
                setChallenges(updated);
                if (updated.every(c => c.done)) markDone('estimating');
            }
        } else {
            setFeedback('wrong');
        }
    };

    return (
        <div
            className="relative select-none"
            style={{ minHeight: 780 }}
        >
            <h2 className="text-2xl font-bold text-gray-800 mb-1">
                Cylinder Volume &amp; Capacity
            </h2>


            <div className="flex flex-col lg:flex-row gap-8 items-start">

                {/* 1. Procedure Column (Left) */}
                <div className="w-full lg:w-72 flex-shrink-0 space-y-4">
                    <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            Procedure
                        </h3>
                        <ul className="space-y-4 text-sm text-slate-600 leading-relaxed">
                            <li className="flex gap-3">
                                <span className="text-black font-bold">1.</span>
                                <span>Choose a <strong>Challenge</strong> from the list or use <strong>Free Mode</strong> to set custom dimensions.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">2.</span>
                                <span>Drag the <strong>cylinder</strong> and the <strong>ruler</strong> to measure dimensions.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">3.</span>
                                <span>Note the <strong>radius (r)</strong> of the base and the <strong>height (h)</strong> of the cylinder.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">4.</span>
                                <span>Use the formula <strong>π × r² × h</strong> to calculate the volume (cm³).</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">5.</span>
                                <span>Enter your values in the <strong>Calculations</strong> panel and verify.</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* 2. Workspace Column (Middle) */}
                <div className="flex-1 w-full space-y-6">
                    <div
                        ref={workspaceRef}
                        className="rounded-none border border-slate-200 bg-slate-50 relative overflow-hidden shadow-inner workspace-canvas"
                        style={{ height: 700 }}
                    >
                        {/* Background dots SVG */}
                        <div className="absolute inset-0 pointer-events-none opacity-20">
                            <svg width="100%" height="100%">
                                <defs>
                                    <pattern id="dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                                        <circle cx="2" cy="2" r="1.2" fill="#94a3b8" />
                                    </pattern>
                                </defs>
                                <rect width="100%" height="100%" fill="url(#dots)" />
                            </svg>
                        </div>

                        {/* Reset Layout Button */}
                        <div className="absolute top-4 left-4 flex gap-2 z-50">
                            <button
                                onClick={handleResetLayout}
                                className="bg-white/90 hover:bg-white text-slate-600 px-3 py-1.5 rounded text-xs font-bold shadow-sm border border-slate-200 flex items-center gap-1.5 transition-colors"
                                title="Reset layout to default positions"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                                    <path d="M3 3v5h5" />
                                </svg>
                                Reset
                            </button>
                        </div>

                        {/* Draggable Cylinder and Ruler */}
                        <Draggable pos={cylPos} onPosChange={setCylPos} zIndex={40} getContainer={getContainer}>
                            <InlineCylinder r={dims.r} h={dims.h} />
                        </Draggable>

                        <Draggable 
                            pos={rulerPos} 
                            onPosChange={setRulerPos} 
                            zIndex={50} 
                            getContainer={getContainer} 
                            fullContainment={true}
                            style={{ transform: `rotate(${rulerAngle}deg)`, transformOrigin: '0 50%' }}
                        >
                            <RulerSVG onRotateMouseDown={handleRotateMouseDown} />

                            {/* Angle badge */}
                            <div style={{
                                position: 'absolute', bottom: -22, left: '50%',
                                transform: 'translateX(-50%)',
                                background: '#1e293b', color: '#f8fafc',
                                fontSize: 10, padding: '1px 6px', borderRadius: 0,
                                pointerEvents: 'none', whiteSpace: 'nowrap',
                            }}>
                                {((rulerAngle % 360) + 360) % 360 | 0}°
                            </div>
                        </Draggable>
                    </div>

                    {/* Controls Area */}
                    <div className="bg-white border border-slate-200 rounded-none p-6 shadow-sm">
                        {activeCh === null ? (
                            <div className="space-y-5">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Free Mode Settings</h4>
                                {[
                                    { name: 'Radius', val: radius, setter: setRadius, max: 7, color: '#10b981', accent: 'accent-emerald-500', labelColor: 'text-emerald-500' },
                                    { name: 'Height', val: height, setter: setHeight, max: 14, color: '#06b6d4', accent: 'accent-cyan-500', labelColor: 'text-cyan-500' },
                                ].map(item => (
                                    <div key={item.name} className="flex items-center gap-4">
                                        <span className="text-sm font-semibold text-slate-700 w-16">{item.name}</span>
                                        <input
                                            type="range" min="1" max={item.max} value={item.val}
                                            onChange={e => { item.setter(Number(e.target.value)); resetInputs(); }}
                                            className={`flex-1 h-1.5 bg-slate-100 rounded-none appearance-none cursor-pointer ${item.accent}`}
                                            style={{
                                                background: `linear-gradient(to right, ${item.color} 0%, ${item.color} ${(item.val - 1) / (item.max - 1) * 100}%, #f1f5f9 ${(item.val - 1) / (item.max - 1) * 100}%, #f1f5f9 100%)`
                                            }}
                                        />
                                        <span className="text-xs font-mono font-bold w-20 text-slate-400 text-right flex items-center justify-end gap-1">
                                            {feedback === 'correct' ? (
                                                <span className="text-emerald-600 font-bold">🔓 {item.val} cm</span>
                                            ) : (
                                                <span className={`${item.labelColor} font-bold`} title="Verify results to unlock values">🔒 ? cm</span>
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div>
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Active Challenge</h4>
                                <div className="p-4 bg-teal-50 border border-teal-100 rounded-none flex items-center justify-between">
                                    <span className="font-bold text-teal-800">{challenges[activeCh].label}</span>
                                    <button
                                        onClick={() => { setActiveCh(null); resetInputs(); }}
                                        className="text-xs text-teal-600 font-bold hover:underline"
                                    >
                                        Exit Challenge
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm">
                        <p className="text-sm font-bold text-slate-700 mb-3">Experiment Challenges</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {challenges.map((ch, i) => (
                                <button key={i}
                                    onClick={() => { setActiveCh(i); resetInputs(); setCylPos({ x: 60, y: 60 }); }}
                                    disabled={ch.done}
                                    className={`text-left px-4 py-3 rounded-none border text-sm transition-all ${ch.done
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 opacity-60'
                                        : activeCh === i
                                            ? 'bg-teal-600 border-teal-600 text-white shadow-md'
                                            : 'bg-white border-slate-200 hover:border-teal-300 text-slate-700'
                                        }`}
                                >
                                    <div className="flex flex-col gap-1">
                                        <span className="font-bold">{ch.label}</span>
                                        {ch.done ? <span className="text-[10px] uppercase tracking-wider">Completed ✓</span> : <span className="text-[10px] uppercase tracking-wider opacity-60">Start</span>}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* 3. Calculations Column (Right) */}
                <div className="w-full lg:w-72 flex-shrink-0 space-y-6">
                    <div className="bg-[#1e293b] rounded-none p-5 shadow-lg shadow-teal-100 text-white">
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-1">Formula</p>
                        <p className="text-xl font-black">Volume = π × r² × h</p>
                        <p className="text-[10px] mt-2 opacity-70">π ≈ 3.14159</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-none p-5 shadow-sm space-y-5">
                        <h4 className="text-sm font-bold text-slate-800 pb-2 border-b border-slate-100">Measurements</h4>

                        <div className="space-y-4">
                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 ml-1">
                                    Radius (r) (cm)
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={inputR}
                                        onChange={e => { setInputR(e.target.value); setFeedback(null); }}
                                        className="w-full bg-slate-50 border border-teal-100 rounded-none px-3 py-2 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal-400"
                                        placeholder="0.0"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs opacity-40">cm</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 ml-1">
                                    Height (h) (cm)
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={inputH}
                                        onChange={e => { setInputH(e.target.value); setFeedback(null); }}
                                        className="w-full bg-slate-50 border border-teal-100 rounded-none px-3 py-2 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal-400"
                                        placeholder="0.0"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs opacity-40">cm</span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2">
                            <label className="text-sm font-bold text-slate-800 block mb-2">Total Capacity:</label>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={userCapacity}
                                    onChange={e => { setUserCapacity(e.target.value); setFeedback(null); }}
                                    className="w-full bg-teal-50/50 border border-teal-200 rounded-none px-4 py-3 text-lg font-bold text-teal-900 focus:ring-2 focus:ring-teal-400 focus:outline-none"
                                    placeholder="?"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-teal-600">cm³</span>
                            </div>
                        </div>

                        <button
                            onClick={checkAnswer}
                            disabled={inputR === '' || inputH === '' || userCapacity === ''}
                            className="w-full py-3 bg-slate-900 text-white rounded-none font-bold hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-all shadow-md active:scale-[0.98]"
                        >
                            Verify Results
                        </button>

                        {feedback === 'correct' && (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-none p-3 text-center animate-bounce">
                                Correct! Volume ≈ {actualCapacity} cm³
                            </div>
                        )}
                        {feedback === 'wrong' && (
                            <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-none p-3 text-center">
                                ❌ Check dimensions or calculation.
                            </div>
                        )}
                    </div>
                </div>
            </div>



            <div className="mt-12">{navBtn}</div>
        </div>
    );
}

export default EstimatingCapacity;