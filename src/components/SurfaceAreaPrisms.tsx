import { useState, useRef, useEffect, useCallback } from 'react';
import { CommonProps } from '../types';
import PrismSVG from './visualizations/PrismSVG';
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

function SurfaceAreaPrisms({ markDone, navBtn }: CommonProps) {
    const [b, setB] = useState(8);
    const [h, setH] = useState(6);
    const [l, setL] = useState(10);

    const [inputB, setInputB] = useState('');
    const [inputH, setInputH] = useState('');
    const [inputL, setInputL] = useState('');
    const [inputS, setInputS] = useState('');
    const [inputTriArea, setInputTriArea] = useState('');
    const [inputTwoTriArea, setInputTwoTriArea] = useState('');
    const [substitution, setSubstitution] = useState('');
    const [userSA, setUserSA] = useState('');
    const [feedback, setFeedback] = useState<'correct' | 'dim_wrong' | 's_wrong' | 'barea_wrong' | 'perim_wrong' | 'sub_wrong' | 'sa_wrong' | null>(null);

    const [rulerPos, setRulerPos] = useState({ x: 150, y: 680 });
    const [rulerAngle, setRulerAngle] = useState(0);
    const [prismPos, setPrismPos] = useState({ x: 150, y: 150 });

    const handleResetLayout = () => {
        setRulerPos({ x: 150, y: 680 });
        setRulerAngle(0);
        setPrismPos({ x: 150, y: 150 });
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
        const measuredB = Number(inputB);
        const measuredH = Number(inputH);
        const measuredL = Number(inputL);
        const measuredS = Number(inputS);
        const measuredTriArea = Number(inputTriArea);
        const measuredTwoTriArea = Number(inputTwoTriArea);

        const isMeasurementsCorrect =
            Math.abs(measuredB - b) <= 0.1 &&
            Math.abs(measuredH - h) <= 0.1 &&
            Math.abs(measuredL - l) <= 0.1;

        // Slant side for isosceles triangle: s = sqrt(h^2 + (b/2)^2)
        const expectedS = Math.sqrt(Math.pow(h, 2) + Math.pow(b / 2, 2));
        const isSCorrect = Math.abs(measuredS - expectedS) <= 0.5;

        // Area of a triangular face = 1/2 * b * h
        const expectedTriArea = 0.5 * b * h;
        const isTriAreaCorrect = Math.abs(measuredTriArea - expectedTriArea) <= 0.1;

        // Area of two triangular faces = 2 * (1/2 * b * h)
        const expectedTwoTriArea = 2 * expectedTriArea;
        const isTwoTriAreaCorrect = Math.abs(measuredTwoTriArea - expectedTwoTriArea) <= 0.1;
        
        // Check substitution
        const normalizedSub = substitution.replace(/\s+/g, '').replace(/x/g, '*').replace(/X/g, '*');
        const isSubCorrect = normalizedSub.includes(`${measuredTwoTriArea}`) && 
                             normalizedSub.includes(`${measuredL}`) &&
                             (normalizedSub.includes(`${measuredS}`) || normalizedSub.includes(`${expectedS.toFixed(1)}`) || normalizedSub.includes(`${Math.round(expectedS)}`)) &&
                             normalizedSub.includes(`${measuredB}`);

        const expectedSA = expectedTwoTriArea + 2 * (expectedS * l) + (b * l);
        const isSACorrect = Math.abs(Number(userSA) - expectedSA) < 0.5;

        if (isMeasurementsCorrect && isSCorrect && isTriAreaCorrect && isTwoTriAreaCorrect && isSubCorrect && isSACorrect) {
            setFeedback('correct');
            markDone('prisms');
        } else if (!isMeasurementsCorrect) {
            setFeedback('dim_wrong');
        } else if (!isSCorrect) {
            setFeedback('s_wrong');
        } else if (!isTriAreaCorrect) {
            setFeedback('barea_wrong');
        } else if (!isTwoTriAreaCorrect) {
            setFeedback('perim_wrong');
        } else if (!isSubCorrect) {
            setFeedback('sub_wrong');
        } else {
            setFeedback('sa_wrong');
        }
    };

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
                                <span>Measure the <strong>perpendicular height</strong> and the <strong>base</strong> of the triangular cross-section.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">2.</span>
                                <span>Calculate the <strong>area of a triangular face</strong> using ½(bh).</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">3.</span>
                                <span>Measure the <strong>length</strong> and <strong>width</strong> (slant edge) of each rectangular face.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">4.</span>
                                <span>Calculate the <strong>area of two triangular faces</strong> by multiplying by 2.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="text-black font-bold">5.</span>
                                <span>Add the area of the two triangular faces to the total area of the rectangular faces to find the <strong>Total SA</strong>.</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="flex-1 w-full flex flex-col min-h-[780px]">
                    <div
                        ref={workspaceRef}
                        className="rounded-none relative overflow-hidden border border-slate-200 shadow-inner flex-1"
                        style={{
                            backgroundColor:'#f8fffc',
                            backgroundImage:[
                                'linear-gradient(rgba(0,97,168,0.25) 1px, transparent 1px)',
                                'linear-gradient(90deg, rgba(0,97,168,0.25) 1px, transparent 1px)'
                            ].join(','),
                            backgroundSize:'20px 20px',
                            backgroundPosition:'-1px -1px'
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
                        <div className="absolute top-4 right-4 z-40 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-none p-4 shadow-sm w-72">
                            <div className="space-y-4">
                                {[
                                    { name: 'Base', val: b, setter: setB, color: '#f59e0b', min: 4, max: 10, accent: 'accent-amber-500', labelColor: 'text-amber-500' },
                                    { name: 'Height', val: h, setter: setH, color: '#10b981', min: 4, max: 8, accent: 'accent-emerald-500', labelColor: 'text-emerald-500' },
                                    { name: 'Length', val: l, setter: setL, color: '#3b82f6', min: 6, max: 12, accent: 'accent-blue-500', labelColor: 'text-blue-500' },
                                ].map((item) => (
                                    <div key={item.name} className="flex items-center gap-4">
                                        <span className="text-sm font-semibold text-slate-700 w-16">{item.name}</span>
                                        <input
                                            type="range" min={item.min} max={item.max} value={item.val}
                                            onChange={e => {
                                                item.setter(Number(e.target.value));
                                                setFeedback(null);
                                            }}
                                            className={`flex-1 h-2 bg-slate-100 rounded-none appearance-none cursor-pointer ${item.accent}`}
                                            style={{
                                                background: `linear-gradient(to right, ${item.color} 0%, ${item.color} ${(item.val - item.min) / (item.max - item.min) * 100}%, #e2e8f0 ${(item.val - item.min) / (item.max - item.min) * 100}%, #e2e8f0 100%)`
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

                        <Draggable pos={prismPos} onPosChange={setPrismPos} zIndex={10} getContainer={getContainer}>
                            <PrismSVG b={b} h={h} l={l} PX={30} />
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
                        <p className="text-base font-bold leading-tight">SA = 2(½bh) + 2(sl) + bl</p>
                    </div>

                    <div className="bg-white border border-slate-100 rounded-none p-6 shadow-sm space-y-8">
                        {/* Measurements Section */}
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { label: 'BASE (b) (cm)', value: inputB, setter: setInputB },
                                { label: 'HEIGHT (h) (cm)', value: inputH, setter: setInputH },
                                { label: 'LENGTH (L) (cm)', value: inputL, setter: setInputL },
                                { label: 'SLANT (s) (cm)', value: inputS, setter: setInputS },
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
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Intermediate Calculations */}
                        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-6">
                            {[
                                { label: 'AREA OF A TRIANGULAR FACE (cm²)', value: inputTriArea, setter: setInputTriArea },
                                { label: 'AREA OF TWO TRIANGULAR FACES (cm²)', value: inputTwoTriArea, setter: setInputTwoTriArea },
                            ].map((input) => (
                                <div key={input.label} className="space-y-1.5">
                                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{input.label}</label>
                                    <input
                                        type="text" value={input.value}
                                        placeholder="0.0"
                                        onChange={e => { input.setter(e.target.value); setFeedback(null); }}
                                        className="w-full bg-[#fcfdfe] border border-[#dce9f8] rounded-none px-4 py-3 text-sm focus:outline-none focus:border-[#00aeef] transition-colors"
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Calculation Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">
                                Calculation (2(½bh) + 2(sl) + bl):
                            </h4>
                            <div className="space-y-1.5">
                                <input
                                    type="text" value={substitution}
                                    placeholder="e.g. 24 + 2*(16*5) + (8*16)"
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
                            disabled={!userSA || !inputB || !inputH || !inputL || !substitution}
                            className="w-full py-4 bg-slate-200 text-slate-500 rounded-none font-bold hover:bg-[#00aeef] hover:text-white transition-all disabled:opacity-50 active:scale-[0.98] shadow-sm"
                        >
                            Verify Results
                        </button>

                        {feedback === 'correct' && (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-none p-4 text-center">Correct!</div>
                        )}
                        {feedback === 'dim_wrong' && (
                            <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-none p-4 text-center">Check dimensions.</div>
                        )}
                        {feedback === 's_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Slant side (s) is incorrect.</div>
                        )}
                        {feedback === 'barea_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Area of a triangular face is incorrect.</div>
                        )}
                        {feedback === 'perim_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Area of two triangular faces is incorrect.</div>
                        )}
                        {feedback === 'sub_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Formula substitution incorrect.</div>
                        )}
                        {feedback === 'sa_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-none p-4 text-center">Total SA calculation error.</div>
                        )}
                    </div>
                </div>
            </div>
            <div className="mt-auto">{navBtn}</div>
        </div>
    );
}

export default SurfaceAreaPrisms;
