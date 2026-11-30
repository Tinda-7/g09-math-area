import { useState, useRef } from 'react';
import { CommonProps } from '../types';
import { PAPER, ProcedurePanel, CanvasToolbar, ResetButton, Tick, measureClass, near } from './lab/LabKit';
import PrismSVG from './visualizations/PrismSVG';
import Draggable from './instruments/Draggable';
import RulerInstrument from './instruments/RulerInstrument';


function SurfaceAreaPrisms({ markDone, activityMenu }: CommonProps) {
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

    /* Procedure progress: the first step whose inputs are still empty. */
    /* Each value is checked as it is typed, with Verify's tolerances (slant ±0.5 cm, others ±0.1). */
    const slant = Math.sqrt(h * h + (b / 2) ** 2);
    const okB = near(inputB, b, 0.1), okH = near(inputH, h, 0.1), okL = near(inputL, l, 0.1), okS = near(inputS, slant, 0.5);
    const okTri = near(inputTriArea, 0.5 * b * h, 0.1), okTwoTri = near(inputTwoTriArea, b * h, 0.1);
    const prismSteps = [okB && okH, okTri, okL && okS, okTwoTri];
    const activeStep = prismSteps.findIndex(done => !done) === -1 ? 4 : prismSteps.findIndex(done => !done);

    const handleResetLayout = () => {
        setRulerPos({ x: 150, y: 680 });
        setRulerAngle(0);
        setPrismPos({ x: 150, y: 150 });
    };

    const workspaceRef = useRef<HTMLDivElement>(null);

    const getContainer = () => workspaceRef.current;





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
                <ProcedurePanel topic="Surface area of a prism" steps={[
                    <>Measure the <strong>perpendicular height</strong> and the <strong>base</strong> of the triangular cross-section.</>,
                    <>Calculate the <strong>area of a triangular face</strong> using ½(bh).</>,
                    <>Measure the <strong>length</strong> and <strong>width</strong> (slant edge) of each rectangular face.</>,
                    <>Calculate the <strong>area of two triangular faces</strong> by multiplying by 2.</>,
                    <>Add the area of the two triangular faces to the total area of the rectangular faces to find the <strong>Total SA</strong>.</>
                ]} active={activeStep} done={feedback === 'correct'} />

                <div className="flex-1 w-full flex flex-col min-h-[780px]">
                    <div
                        ref={workspaceRef}
                        className="relative overflow-hidden flex-1"
                        style={{
                            ...PAPER,
                        }}
                    >
                        {/* Canvas toolbar (template): Reset + Activities */}
                        <CanvasToolbar><ResetButton onClick={handleResetLayout} />{activityMenu}</CanvasToolbar>

                        {/* Sliders Overlay */}
                        <div className="absolute top-14 right-4 z-40 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg p-4 shadow-sm w-72">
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
                                            className={`flex-1 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer ${item.accent}`}
                                            style={{
                                                background: `linear-gradient(to right, ${item.color} 0%, ${item.color} ${(item.val - item.min) / (item.max - item.min) * 100}%, #e2e8f0 ${(item.val - item.min) / (item.max - item.min) * 100}%, #e2e8f0 100%)`
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <Draggable pos={prismPos} onPosChange={setPrismPos} zIndex={10} getContainer={getContainer}>
                            <PrismSVG b={b} h={h} l={l} PX={30} known={{ b: okB ? b : undefined, h: okH ? h : undefined, L: okL ? l : undefined, s: okS ? slant : undefined }} />
                        </Draggable>

                        <RulerInstrument
                            pos={rulerPos}
                            angle={rulerAngle}
                            onPosChange={setRulerPos}
                            onAngleChange={setRulerAngle}
                            getContainer={getContainer}
                        />
                    </div>
                </div>

                <div className="w-full lg:w-80 flex-shrink-0 bg-white border-l border-slate-200" style={{ fontFamily: 'Roboto, Arial, sans-serif' }}>
                    <div style={{background:'#f8fafc',padding:'1rem',borderBottom:'0.0625rem solid #e2e8f0',fontWeight:700,color:'#0f172a',fontSize:'1.1rem'}}>CALCULATION</div>
                    <div className="p-4 space-y-4">
                    <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-3 text-orange-900 flex flex-col justify-center">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70 mb-1">Formula</p>
                        <p className="text-base font-bold leading-tight">SA = 2(½bh) + 2(sl) + bl</p>
                    </div>

                    <div className="space-y-6">
                        {/* Measurements Section */}
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { label: 'BASE (b) (cm)', value: inputB, setter: setInputB, ok: okB },
                                { label: 'HEIGHT (h) (cm)', value: inputH, setter: setInputH, ok: okH },
                                { label: 'LENGTH (L) (cm)', value: inputL, setter: setInputL, ok: okL },
                                { label: 'SLANT (s) (cm)', value: inputS, setter: setInputS, ok: okS },
                            ].map((input) => (
                                <div key={input.label} className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{input.label}<Tick ok={input.ok} /></label>
                                    <div className="relative group">
                                        <input
                                            type="text" value={input.value}
                                            placeholder="0.0"
                                            onChange={e => { input.setter(e.target.value); setFeedback(null); }}
                                            className={measureClass(input.ok)}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Intermediate Calculations */}
                        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-6">
                            {[
                                { label: 'AREA OF A TRIANGULAR FACE (cm²)', value: inputTriArea, setter: setInputTriArea, ok: okTri },
                                { label: 'AREA OF TWO TRIANGULAR FACES (cm²)', value: inputTwoTriArea, setter: setInputTwoTriArea, ok: okTwoTri },
                            ].map((input) => (
                                <div key={input.label} className="space-y-1.5">
                                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{input.label}<Tick ok={input.ok} /></label>
                                    <input
                                        type="text" value={input.value}
                                        placeholder="0.0"
                                        onChange={e => { input.setter(e.target.value); setFeedback(null); }}
                                        className={measureClass(input.ok)}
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
                                    className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-orange-500 italic placeholder:text-slate-300"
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
                                    className="w-full bg-white border border-slate-300 rounded-lg px-4 py-4 text-xl font-bold text-slate-800 focus:outline-none focus:border-orange-500 placeholder:text-slate-300 transition-colors"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-orange-600">cm²</span>
                            </div>
                        </div>

                        <button
                            onClick={checkAnswer}
                            disabled={!userSA || !inputB || !inputH || !inputL || !substitution}
                            className="w-full py-4 bg-orange-500 text-white rounded-lg font-bold hover:bg-orange-600 transition-all disabled:opacity-50 active:scale-[0.98] shadow-sm"
                        >
                            Verify Results
                        </button>

                        {feedback === 'correct' && (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg p-4 text-center">Correct!</div>
                        )}
                        {feedback === 'dim_wrong' && (
                            <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-lg p-4 text-center">Check dimensions.</div>
                        )}
                        {feedback === 's_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Slant side (s) is incorrect.</div>
                        )}
                        {feedback === 'barea_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Area of a triangular face is incorrect.</div>
                        )}
                        {feedback === 'perim_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Area of two triangular faces is incorrect.</div>
                        )}
                        {feedback === 'sub_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Formula substitution incorrect.</div>
                        )}
                        {feedback === 'sa_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Total SA calculation error.</div>
                        )}
                    </div>
                </div>
            </div>
                </div>
        </div>
    );
}

export default SurfaceAreaPrisms;
