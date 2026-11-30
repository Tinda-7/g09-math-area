import { useState, useRef } from 'react';
import { CommonProps } from '../types';
import { PAPER, ProcedurePanel, CanvasToolbar, ResetButton } from './lab/LabKit';
import CylinderSVG from './visualizations/CylinderSVG';
import Draggable from './instruments/Draggable';
import RulerInstrument from './instruments/RulerInstrument';


function SurfaceAreaCylinders({ markDone, activityMenu }: CommonProps) {
    const [r, setR] = useState(4);
    const [h, setH] = useState(10);

    const [inputR, setInputR] = useState('');
    const [inputH, setInputH] = useState('');
    const [userSA, setUserSA] = useState('');
    const [substitution, setSubstitution] = useState('');
    const [feedback, setFeedback] = useState<'correct' | 'dim_wrong' | 'sub_wrong' | 'sa_wrong' | null>(null);

    const [rulerPos, setRulerPos] = useState({ x: 150, y: 680 });
    const [rulerAngle, setRulerAngle] = useState(0);
    const [cylPos, setCylPos] = useState({ x: 150, y: 150 });

    const handleResetLayout = () => {
        setRulerPos({ x: 150, y: 680 });
        setRulerAngle(0);
        setCylPos({ x: 150, y: 150 });
    };

    const workspaceRef = useRef<HTMLDivElement>(null);

    const getContainer = () => workspaceRef.current;





    const checkAnswer = () => {
        const measuredR = Number(inputR);
        const measuredH = Number(inputH);

        const isMeasurementsCorrect =
            Math.abs(measuredR - r) <= 0.2 &&
            Math.abs(measuredH - h) <= 0.2;

        // Check substitution - simple string matching or basic normalization
        const normalizedSub = substitution.replace(/\s+/g, '').replace(/x/g, '*').replace(/X/g, '*');
        const expectedSubPart = `2*3.14*${measuredR}*(${measuredH}+${measuredR})`;
        const expectedSubPartAlt = `2*3.14*${measuredR}*(${measuredR}+${measuredH})`;
        
        const isSubCorrect = normalizedSub.includes(`${measuredR}`) && 
                             normalizedSub.includes(`${measuredH}`) &&
                             (normalizedSub.includes('3.14') || normalizedSub.includes('3.142'));

        const expectedSA = 2 * Math.PI * measuredR * (measuredH + measuredR);
        const isSACorrect = Math.abs(Number(userSA) - expectedSA) < 1;

        if (isMeasurementsCorrect && isSubCorrect && isSACorrect) {
            setFeedback('correct');
            markDone('cylinders');
        } else if (!isMeasurementsCorrect) {
            setFeedback('dim_wrong');
        } else if (!isSubCorrect) {
            setFeedback('sub_wrong');
        } else {
            setFeedback('sa_wrong');
        }
    };

    return (
        <div className="relative select-none flex flex-col flex-1 h-full min-h-[850px]">

            <div className="flex flex-col lg:flex-row gap-0 items-stretch flex-1">
                <ProcedurePanel topic="Surface area of a cylinder" steps={[
                    <>Modify the <strong>Radius</strong> and <strong>Height</strong> using sliders.</>,
                    <>Measure the radius (from center of base) and vertical height.</>,
                    <>Calculate TSA = 2πr(h + r). Use π ≈ 3.142.</>
                ]} />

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
                        <div className="absolute top-14 right-4 z-40 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg p-4 shadow-sm w-96">
                            <div className="space-y-4">
                                {[
                                    { name: 'Radius', val: r, setter: setR, color: '#10b981', min: 2, max: 6, accent: 'accent-emerald-500', labelColor: 'text-emerald-500' },
                                    { name: 'Height', val: h, setter: setH, color: '#06b6d4', min: 4, max: 14, accent: 'accent-cyan-500', labelColor: 'text-cyan-500' },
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

                        <Draggable pos={cylPos} onPosChange={setCylPos} zIndex={10} getContainer={getContainer}>
                            <CylinderSVG r={r} h={h} PX={30} />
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
                        <p className="text-base font-bold leading-tight">Surface Area = 2πr × (h + r)</p>
                        <p className="text-[11px] mt-1 opacity-60">π ≈ 3.142</p>
                    </div>

                    <div className="space-y-6">
                        {/* Measurements Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">Measurements</h4>
                            {[
                                { label: 'BASE RADIUS (R) (CM)', value: inputR, setter: setInputR },
                                { label: 'CYLINDER HEIGHT (H) (CM)', value: inputH, setter: setInputH },
                            ].map((input) => (
                                <div key={input.label} className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{input.label}</label>
                                    <div className="relative group">
                                        <input
                                            type="text" value={input.value}
                                            placeholder="0.0"
                                            onChange={e => { input.setter(e.target.value); setFeedback(null); }}
                                            className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                                        />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">cm</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Calculation Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">
                                Calculation (2πr × (h + r)):
                            </h4>
                            <div className="space-y-1.5">
                                <input
                                    type="text" value={substitution}
                                    placeholder="e.g. 2 * 3.14 * 5 * (10 + 5)"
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
                            disabled={!userSA || !inputR || !inputH || !substitution}
                            className="w-full py-4 bg-orange-500 text-white rounded-lg font-bold hover:bg-orange-600 transition-all disabled:opacity-50 active:scale-[0.98] shadow-sm"
                        >
                            Verify Results
                        </button>

                        {feedback === 'correct' && (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg p-4 text-center animate-in zoom-in-95 fill-mode-both">Correct!</div>
                        )}
                        {feedback === 'dim_wrong' && (
                            <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-lg p-4 text-center">Check dimensions.</div>
                        )}
                        {feedback === 'sub_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Formula substitution incorrect.</div>
                        )}
                        {feedback === 'sa_wrong' && (
                            <div className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-4 text-center">Calculation error.</div>
                        )}
                    </div>
                </div>
            </div>
                </div>
        </div>
    );
}

export default SurfaceAreaCylinders;
