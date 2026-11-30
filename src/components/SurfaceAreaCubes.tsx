import { useState, useRef } from 'react';
import { CommonProps } from '../types';
import { PAPER, ProcedurePanel, CanvasToolbar, ResetButton } from './lab/LabKit';
import CuboidSVG from './visualizations/CuboidSVG';
import Draggable from './instruments/Draggable';
import RulerInstrument from './instruments/RulerInstrument';


function SurfaceAreaCubes({ markDone, activityMenu }: CommonProps) {
    const [side, setSide] = useState(6);

    const [inputSide, setInputSide] = useState('');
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

    const workspaceRef = useRef<HTMLDivElement>(null);

    const getContainer = () => workspaceRef.current;





    const checkAnswer = () => {
        const measuredSide = Number(inputSide);

        const isMeasurementsCorrect = Math.abs(measuredSide - side) <= 0.2;
        
        // Check substitution
        const normalizedSub = substitution.replace(/\s+/g, '').replace(/x/g, '*').replace(/X/g, '*');
        const isSubCorrect = normalizedSub.includes('6*') && 
                             (normalizedSub.includes(`${measuredSide}*${measuredSide}`) || 
                              normalizedSub.includes(`${measuredSide}^2`) ||
                              normalizedSub.includes(`${measuredSide}**2`));

        const expectedSA = 6 * (measuredSide * measuredSide);
        const isSACorrect = Math.abs(Number(userSA) - expectedSA) < 0.1;

        if (isMeasurementsCorrect && isSubCorrect && isSACorrect) {
            setFeedback('correct');
            markDone('cubes');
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
                <ProcedurePanel topic="Surface area of a cube" steps={[
                    <>Modify the <strong>Side Length (a)</strong> using the slider.</>,
                    <>Align the ruler with an edge to measure its length.</>,
                    <>Calculate the total <strong>Surface Area</strong> using SA = 6a².</>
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
                                <div className="flex items-center gap-4">
                                    <span className="text-sm font-semibold text-slate-700 w-24">Side Length</span>
                                    <input
                                        type="range" min="2" max="10" value={side}
                                        onChange={e => {
                                            setSide(Number(e.target.value));
                                            setFeedback(null);
                                        }}
                                        className="flex-1 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-orange-500"
                                        style={{
                                            background: `linear-gradient(to right, #f97316 0%, #f97316 ${(side - 2) / 8 * 100}%, #e2e8f0 ${(side - 2) / 8 * 100}%, #e2e8f0 100%)`
                                        }}
                                    />
                                    <span className="text-xs font-mono font-bold w-20 text-slate-400 text-right flex items-center justify-end gap-1">
                                        {feedback === 'correct' ? (
                                            <span className="text-emerald-600 font-bold">🔓 {side} cm</span>
                                        ) : (
                                            <span className="text-orange-700 font-bold" title="Verify results to unlock values">🔒 ? cm</span>
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <Draggable pos={cuboidPos} onPosChange={setCuboidPos} zIndex={10} getContainer={getContainer}>
                            <CuboidSVG l={side} w={side} h={side} PX={30} />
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
                        <p className="text-base font-bold leading-tight">Surface Area = 6 × a²</p>
                    </div>

                    <div className="space-y-6">
                        {/* Measurements Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">Measurements</h4>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">MEASURED SIDE (A) (CM)</label>
                                <div className="relative group">
                                    <input
                                        type="text" value={inputSide}
                                        placeholder="0.0"
                                        onChange={e => { setInputSide(e.target.value); setFeedback(null); }}
                                        className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                                    />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">cm</span>
                                </div>
                            </div>
                        </div>

                        {/* Calculation Section */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800 tracking-tight">
                                Calculation (6 × a × a):
                            </h4>
                            <div className="space-y-1.5">
                                <input
                                    type="text" value={substitution}
                                    placeholder="e.g. 6 * 5^2"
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
                            disabled={!userSA || !inputSide || !substitution}
                            className="w-full py-4 bg-orange-500 text-white rounded-lg font-bold hover:bg-orange-600 transition-all disabled:opacity-50 active:scale-[0.98] shadow-sm"
                        >
                            Verify Results
                        </button>

                        {feedback === 'correct' && (
                            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg p-4 text-center">Correct!</div>
                        )}
                        {feedback === 'dim_wrong' && (
                            <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-lg p-4 text-center">Check measurement.</div>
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

export default SurfaceAreaCubes;
