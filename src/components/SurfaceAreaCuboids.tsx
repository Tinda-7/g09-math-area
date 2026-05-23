import { useState, useRef, useEffect, useCallback } from 'react';
import { CommonProps } from '../types';
import CuboidSVG from './visualizations/CuboidSVG';
import RulerSVG from './visualizations/RulerSVG';

// ── Generic Draggable Component ──────────────────────────────────────────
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

// RulerSVG imported from visualizations

function SurfaceAreaCuboids({ markDone, navBtn }: CommonProps) {
    const [l, setL] = useState(8);
    const [w, setW] = useState(7);
    const [h, setH] = useState(6);

    const [inputL, setInputL] = useState('');
    const [inputW, setInputW] = useState('');
    const [inputH, setInputH] = useState('');
    const [substitution, setSubstitution] = useState('');
    const [userSA, setUserSA] = useState('');
    const [feedback, setFeedback] = useState<'correct' | 'dim_wrong' | 'sub_wrong' | 'sa_wrong' | null>(null);

    const [rulerPos, setRulerPos] = useState({ x: 150, y: 680 });
    const [rulerAngle, setRulerAngle] = useState(0);
    const [cuboidPos, setCuboidPos] = useState({ x: 150, y: 150 });

    const handleResetLayout = () => {
        setRulerPos({ x: 150, y: 680 });
        setRulerAngle(0);
        setCuboidPos({ x: 150, y: 150 });
    };

    const rotateDrag = useRef({ active: false, angleOffset: 0 });
    const workspaceRef = useRef<HTMLDivElement>(null);

    const getContainer = () => workspaceRef.current;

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

    const checkAnswer = () => {
        const measuredL = Number(inputL);
        const measuredW = Number(inputW);
        const measuredH = Number(inputH);

        const isMeasurementsCorrect =
            Math.abs(measuredL - l) <= 0.2 &&
            Math.abs(measuredW - w) <= 0.2 &&
            Math.abs(measuredH - h) <= 0.2;

        // Check substitution
        const normalizedSub = substitution.replace(/\s+/g, '').replace(/x/g, '*').replace(/X/g, '*');
        const isSubCorrect = normalizedSub.includes('2*(') &&
            normalizedSub.includes(`${measuredL}*${measuredW}`) &&
            normalizedSub.includes(`${measuredW}*${measuredH}`) &&
            normalizedSub.includes(`${measuredH}*${measuredL}`);

        const expectedSA = 2 * (measuredL * measuredW + measuredW * measuredH + measuredH * measuredL);
        const isSACorrect = Math.abs(Number(userSA) - expectedSA) < 0.1;

        if (isMeasurementsCorrect && isSubCorrect && isSACorrect) {
            setFeedback('correct');
            markDone('cuboids');
        } else if (!isMeasurementsCorrect) {
            setFeedback('dim_wrong');
        } else if (!isSubCorrect) {
            setFeedback('sub_wrong');
        } else {
            setFeedback('sa_wrong');
        }
    };
    //updates

    return (
        <div className="relative select-none flex flex-col flex-1 h-full min-h-[850px]">

            <div className="flex flex-col lg:flex-row gap-0 items-stretch flex-1">
                <div className="w-full lg:w-72 flex-shrink-0 space-y-4">
                    <div className="bg-white rounded-none p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            Procedure
                        </h3>
                        <ul className="space-y-4 text-sm text-slate-600 leading-relaxed">
                            <li className="flex gap-3">
                                <span className="text-black font-bold">1.</span>
                                <span>Adjust <strong>Length</strong>, <strong>Width</strong>, and <strong>Height</strong> using sliders.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">2.</span>
                                <span>Measure each different edge using the ruler.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">3.</span>
                                <span>Calculate TSA = 2(lw + wh + hl).</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="flex-1 w-full flex flex-col min-h-[780px]">
                    <div
                        ref={workspaceRef}
                        className="rounded-none relative overflow-hidden border border-slate-200 shadow-inner flex-1"
                        style={{
                            backgroundColor: '#f8fffc',
                            backgroundImage: [
                                'linear-gradient(rgba(0,97,168,0.25) 1px, transparent 1px)',
                                'linear-gradient(90deg, rgba(0,97,168,0.25) 1px, transparent 1px)'
                            ].join(','),
                            backgroundSize: '20px 20px',
                            backgroundPosition: '-1px -1px'
                        }}
                    >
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

                        {/* Sliders Overlay */}
                        <div className="absolute top-4 right-4 z-40 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-none p-4 shadow-sm w-96">
                            <div className="space-y-4">
                                {[
                                    { name: 'Length', val: l, setter: setL, color: '#f59e0b', accent: 'accent-amber-500', labelColor: 'text-amber-500' },
                                    { name: 'Width', val: w, setter: setW, color: '#3b82f6', accent: 'accent-blue-500', labelColor: 'text-blue-500' },
                                    { name: 'Height', val: h, setter: setH, color: '#10b981', accent: 'accent-emerald-500', labelColor: 'text-emerald-500' },
                                ].map((item) => (
                                    <div key={item.name} className="flex items-center gap-4">
                                        <span className="text-sm font-semibold text-slate-700 w-16">{item.name}</span>
                                        <input
                                            type="range" min="2" max="10" value={item.val}
                                            onChange={e => {
                                                item.setter(Number(e.target.value));
                                                setFeedback(null);
                                            }}
                                            className={`flex-1 h-2 bg-slate-100 rounded-none appearance-none cursor-pointer ${item.accent}`}
                                            style={{
                                                background: `linear-gradient(to right, ${item.color} 0%, ${item.color} ${(item.val - 2) / 8 * 100}%, #e2e8f0 ${(item.val - 2) / 8 * 100}%, #e2e8f0 100%)`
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
                        </div>

                        <Draggable pos={cuboidPos} onPosChange={setCuboidPos} zIndex={10} getContainer={getContainer}>
                            <CuboidSVG l={l} w={w} h={h} PX={30} />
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
                        </Draggable>
                    </div>
                </div>

                <div className="w-full lg:w-80 flex-shrink-0 space-y-6">
                    <div className="bg-[#0061a8] rounded-none px-4 py-3 shadow-sm text-white relative overflow-hidden h-24 flex flex-col justify-center">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70 mb-1">Formula</p>
                        <p className="text-base font-bold leading-tight">Surface Area = 2(lw + wh + hl)</p>
                    </div>

                    <div className="bg-white border border-slate-100 rounded-none p-6 shadow-sm space-y-8">
                        {/* Measurements Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">Measurements</h4>
                            {[
                                { label: 'LENGTH (L) (CM)', value: inputL, setter: setInputL },
                                { label: 'WIDTH (W) (CM)', value: inputW, setter: setInputW },
                                { label: 'HEIGHT (H) (CM)', value: inputH, setter: setInputH },
                            ].map((input) => (
                                <div key={input.label} className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{input.label}</label>
                                    <div className="relative group">
                                        <input
                                            type="text" value={input.value}
                                            placeholder="0.0"
                                            onChange={e => { input.setter(e.target.value); setFeedback(null); }}
                                            className="w-full bg-[#f8fbff] border border-[#dce9f8] rounded-none px-4 py-3 text-sm focus:outline-none focus:border-[#00aeef] transition-colors"
                                        />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#b8d1eb]">cm</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Calculation Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">
                                Calculation (2 × (lw + wh + hl)):
                            </h4>
                            <div className="space-y-1.5">
                                <input
                                    type="text" value={substitution}
                                    placeholder="e.g. 2 * (5*3 + 3*4 + 4*5)"
                                    onChange={e => { setSubstitution(e.target.value); setFeedback(null); }}
                                    className="w-full bg-[#f8fbff] border border-[#dce9f8] rounded-none px-4 py-3 text-sm focus:outline-none focus:border-[#00aeef] italic placeholder:text-slate-300"
                                />
                            </div>
                        </div>

                        {/* Total Result Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">Total Surface Area:</h4>
                            <div className="relative">
                                <input
                                    type="text" value={userSA}
                                    placeholder="?"
                                    onChange={e => { setUserSA(e.target.value); setFeedback(null); }}
                                    className="w-full bg-[#f8fbff] border border-[#dce9f8] rounded-none px-4 py-4 text-xl font-bold text-slate-800 focus:outline-none focus:border-[#00aeef] placeholder:text-slate-300 transition-colors"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#00aeef]">cm²</span>
                            </div>
                        </div>

                        <button
                            onClick={checkAnswer}
                            disabled={!userSA || !inputL || !inputW || !inputH || !substitution}
                            className="w-full py-4 bg-slate-200 text-slate-500 rounded-none font-bold hover:bg-[#00aeef] hover:text-white transition-all disabled:opacity-50 active:scale-[0.98] shadow-sm"
                        >
                            Verify Results
                        </button>

                        {feedback === 'correct' && (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-none p-4 text-center">Correct!</div>
                        )}
                        {feedback === 'dim_wrong' && (
                            <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-none p-4 text-center">Check measurements.</div>
                        )}
                        {feedback === 'sub_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Formula substitution incorrect.</div>
                        )}
                        {feedback === 'sa_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Calculation error.</div>
                        )}
                    </div>
                </div>
            </div>
            <div className="mt-auto">{navBtn}</div>
        </div>
    );
}

export default SurfaceAreaCuboids;
