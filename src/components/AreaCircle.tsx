import { useState, useRef, useCallback, useEffect, PointerEvent as RPE } from 'react';
import { CommonProps } from '../types';
import CompassSVG from './visualizations/CompassSVG';
import RulerInstrument from './instruments/RulerInstrument';
import {
    PX_PER_CM as PIX_PER_CM, RULER_H, RULER_W, RULER_ZERO_X, Pt,
    dist, isDoubleTap, rulerZero, TapMemo, toRulerLocal, capturePointer, releasePointer,
} from './instruments/geometry';

/** The compass needle snaps onto a marked point within this distance (px). */
const NEEDLE_SNAP = 15;

/* ── helpers ── */
function snapR(px:number){ return Math.round(px/PIX_PER_CM*10)/10; } // snap to 0.1 cm

/* ── CalcPanel ── */
type Phase='measure'|'draw'|'calculate'|'done';

function CalcPanel({ radius, area, phase, setPhase, markDone }: { radius:number; area:number; phase: Phase; setPhase: (p:Phase)=>void; markDone:(s:string)=>void; }) {
    const [radiusInp, setRadiusInp] = useState('');
    const [r2Inp, setR2Inp] = useState('');
    const [calcInp, setCalcInp] = useState('');
    const [areaInp, setAreaInp] = useState('');

    const [feedback, setFeedback] = useState<{
        radius: boolean | null;
        r2: boolean | null;
        calc: boolean | null;
        area: boolean | null;
        message: string;
    }>({ radius: null, r2: null, calc: null, area: null, message: '' });

    useEffect(() => {
        if (phase === 'measure' || phase === 'draw') {
            setRadiusInp('');
            setR2Inp('');
            setCalcInp('');
            setAreaInp('');
            setFeedback({ radius: null, r2: null, calc: null, area: null, message: '' });
        }
    }, [phase]);

    const verify = () => {
        const rVal = parseFloat(radiusInp);
        const r2Val = parseFloat(r2Inp);
        const areaVal = parseFloat(areaInp);

        if (isNaN(rVal) || isNaN(r2Val) || isNaN(areaVal) || !calcInp.trim()) {
            setFeedback(f => ({ ...f, message: 'Please fill in all fields with numbers.' }));
            return;
        }

        const isRadiusCorrect = Math.abs(rVal - radius) <= 0.2;
        const isR2Correct = isRadiusCorrect && Math.abs(r2Val - (rVal**2)) <= 0.5;
        
        // checking if calculation uses 3.14 times r^2
        const isCalcCorrect = calcInp.includes('3.14') && (calcInp.includes(rVal.toString()) || calcInp.includes(r2Val.toString()));
        const isAreaCorrect = Math.abs(areaVal - area) <= 0.5;

        const allCorrect = isRadiusCorrect && isR2Correct && isAreaCorrect;

        setFeedback({
            radius: isRadiusCorrect,
            r2: isR2Correct,
            calc: isCalcCorrect,
            area: isAreaCorrect,
            message: allCorrect
                ? 'Excellent! All measurements and calculations are correct!'
                : !isRadiusCorrect
                ? 'Check your radius measurement.'
                : !isR2Correct
                ? 'Check your R² calculation.'
                : 'Check your area calculation.'
        });

        if (allCorrect) {
            setPhase('done');
            markDone('circle-area');
        }
    };

    const blue = '#0061a8';
    const disabled = phase === 'measure' || phase === 'draw';

    return (
        <div style={{width:240,flexShrink:0,borderRadius:0,overflow:'hidden',boxShadow:'0 4px 24px rgba(0,0,0,.13)',background:'#fff',display:'flex',flexDirection:'column'}}>
            <div style={{background:blue,padding:'12px 16px',color:'#fff',height:96,display:'flex',flexDirection:'column',justifyContent:'center'}}>
                <p style={{fontSize:10,fontWeight:700,letterSpacing:'1.5px',opacity:.85,margin:'0 0 4px'}}>FORMULA</p>
                <p style={{fontSize:16,fontWeight:800,margin:'0 0 4px'}}>Area = π × r²</p>
                <p style={{fontSize:11,opacity:.8,margin:0}}>π ≈ 3.142</p>
            </div>
            <div style={{padding:14,display:'flex',flexDirection:'column',gap:12}}>
                {/* 1. Radius Input */}
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>RADIUS (R)</p>
                    <div style={{display:'flex', alignItems:'center', gap:6}}>
                        <div style={{position:'relative', flex:1}}>
                            <input
                                type="text"
                                value={radiusInp}
                                onChange={e => { setRadiusInp(e.target.value); setFeedback(f => ({ ...f, radius: null })); }}
                                disabled={disabled || phase === 'done'}
                                placeholder={disabled ? 'Locked' : 'e.g. 6.0'}
                                style={{
                                    width:'100%', boxSizing:'border-box', border:`1.5px solid ${feedback.radius === null ? '#e2e8f0' : feedback.radius ? '#22c55e' : '#ef4444'}`,
                                    borderRadius:0, padding:'7px 10px', fontSize:13, outline:'none'
                                }}
                            />
                            <span style={{position:'absolute', right:10, top:8, color:'#94a3b8', fontSize:11}}>cm</span>
                        </div>
                        {feedback.radius !== null && (
                            <span style={{fontSize:16}}>{feedback.radius ? '✅' : '❌'}</span>
                        )}
                    </div>
                </div>

                {/* 2. R2 Input */}
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>R²</p>
                    <div style={{display:'flex', alignItems:'center', gap:6}}>
                        <div style={{position:'relative', flex:1}}>
                            <input
                                type="text"
                                value={r2Inp}
                                onChange={e => { setR2Inp(e.target.value); setFeedback(f => ({ ...f, r2: null })); }}
                                disabled={disabled || phase === 'done'}
                                placeholder={disabled ? 'Locked' : 'e.g. 36.0'}
                                style={{
                                    width:'100%', boxSizing:'border-box', border:`1.5px solid ${feedback.r2 === null ? '#e2e8f0' : feedback.r2 ? '#22c55e' : '#ef4444'}`,
                                    borderRadius:0, padding:'7px 10px', fontSize:13, outline:'none'
                                }}
                            />
                            <span style={{position:'absolute', right:10, top:8, color:'#94a3b8', fontSize:11}}>cm²</span>
                        </div>
                        {feedback.r2 !== null && (
                            <span style={{fontSize:16}}>{feedback.r2 ? '✅' : '❌'}</span>
                        )}
                    </div>
                </div>

                {/* 3. Calculation string */}
                <div>
                    <p style={{fontSize:12,fontWeight:700,color:'#334155',margin:'0 0 5px'}}>Calculation (π × r²):</p>
                    <input
                        type="text"
                        value={calcInp}
                        onChange={e => { setCalcInp(e.target.value); setFeedback(f => ({ ...f, calc: null })); }}
                        disabled={disabled || phase === 'done'}
                        placeholder={disabled ? 'Locked' : 'e.g. 3.142 × 6.0²'}
                        style={{
                            width:'100%', boxSizing:'border-box', border:`1.5px solid ${feedback.calc === null ? '#e2e8f0' : feedback.calc ? '#22c55e' : '#ef4444'}`,
                            borderRadius:0, padding:'7px 10px', fontSize:13, outline:'none'
                        }}
                    />
                </div>

                {/* 4. Total Area Input */}
                <div>
                    <p style={{fontSize:12,fontWeight:700,color:'#334155',margin:'0 0 5px'}}>Total Area:</p>
                    <div style={{display:'flex', alignItems:'center', gap:6}}>
                        <div style={{position:'relative', flex:1}}>
                            <input
                                type="text"
                                value={areaInp}
                                onChange={e => { setAreaInp(e.target.value); setFeedback(f => ({ ...f, area: null })); }}
                                disabled={disabled || phase === 'done'}
                                placeholder={disabled ? 'Locked' : 'Calculate...'}
                                style={{
                                    width:'100%', boxSizing:'border-box', border:`1.5px solid ${feedback.area === null ? '#e2e8f0' : feedback.area ? '#22c55e' : '#ef4444'}`,
                                    borderRadius:0, padding:'7px 10px', fontSize:13, outline:'none'
                                }}
                            />
                            <span style={{position:'absolute', right:10, top:8, color:'#0288d1', fontSize:11, fontWeight:700}}>cm²</span>
                        </div>
                        {feedback.area !== null && (
                            <span style={{fontSize:16}}>{feedback.area ? '✅' : '❌'}</span>
                        )}
                    </div>
                </div>

                {/* Feedback Message */}
                {feedback.message && (
                    <div style={{
                        padding: 8,
                        fontSize: 12,
                        textAlign: 'center',
                        color: feedback.radius !== false && feedback.r2 !== false && feedback.area !== false ? '#16a34a' : '#ef4444',
                        background: feedback.radius !== false && feedback.r2 !== false && feedback.area !== false ? '#f0fdf4' : '#fef2f2',
                        border: `1px solid ${feedback.radius !== false && feedback.r2 !== false && feedback.area !== false ? '#bbf7d0' : '#fecaca'}`,
                    }}>
                        {feedback.message}
                    </div>
                )}

                <button onClick={verify} disabled={disabled || phase === 'done' || !radiusInp || !r2Inp || !calcInp || !areaInp}
                    style={{
                        padding:'10px', borderRadius:0, border:'none', fontWeight:700, fontSize:13,
                        cursor: disabled || phase === 'done' || !radiusInp || !r2Inp || !calcInp || !areaInp ? 'not-allowed' : 'pointer',
                        background: disabled || phase === 'done' ? '#e2e8f0' : feedback.radius && feedback.r2 && feedback.area ? '#22c55e' : '#0ea5e9',
                        color: disabled || phase === 'done' ? '#94a3b8' : '#fff', transition:'all .2s'
                    }}>
                    {phase === 'done' ? '✓ Verified!' : 'Verify Results'}
                </button>
            </div>
        </div>
    );
}

/* ── Main Component ── */

export default function AreaCircle({ markDone, navBtn }: CommonProps) {
    const wsRef = useRef<HTMLDivElement>(null);



    const [rulerPos,  setRulerPos]  = useState({x:60, y:710});
    const [rulerAngle, setRulerAngle] = useState(0);
    const [pinPos,    setPinPos]    = useState({x:200,y:350});
    const [pencilPos, setPencilPos] = useState({x:380,y:350});
    const [radiusCm,  setRadiusCm]  = useState(0);
    const [phase,     setPhase]     = useState<Phase>('measure');
    const [compassAngle, setCompassAngle] = useState(0);
    const [isAutoAnimating, setIsAutoAnimating] = useState(false);

    const [paths,       setPaths]       = useState<string[]>([]);
    const [curPath,     setCurPath]     = useState('');
    const [sweepTotal,  setSweepTotal]  = useState(0);
    const [markedPoints, setMarkedPoints] = useState<{x:number;y:number;label:string}[]>([]);
    const lastClickRef = useRef<TapMemo>(null);

    const handleReset = () => {
        setRulerPos({x:60, y:710});
        setRulerAngle(0);
        setPinPos({x:200,y:350});
        setPencilPos({x:380,y:350});
        setRadiusCm(0);
        setPhase('measure');
        setCompassAngle(0);
        setPaths([]);
        setCurPath('');
        setSweepTotal(0);
        setMarkedPoints([]);
        lastClickRef.current = null;
    };

    const dragRef = useRef<{who:'pin'|'pencil'|null, ox:number, oy:number}>({who:null,ox:0,oy:0});
    const compassRotateDrag = useRef({ active: false, angleOffset: 0 });
    const lastAngRef = useRef<number|null>(null);
    const drawingRef = useRef(false);

    /* Compass head (orange hinge button): rotate the compass about its needle and draw. */
    const handleCompassRotatePointerDown = (e: React.PointerEvent) => {
        if (isAutoAnimating) return;
        e.stopPropagation();
        e.preventDefault();
        const p = toWS(e);
        const mouseAngle = Math.atan2(p.y - pinPos.y, p.x - pinPos.x) * (180 / Math.PI);
        compassRotateDrag.current = { active: true, angleOffset: compassAngle - mouseAngle };
        lastAngRef.current = Math.atan2(pencilPos.y - pinPos.y, pencilPos.x - pinPos.x);
        setCurPath(`M ${pencilPos.x.toFixed(1)} ${pencilPos.y.toFixed(1)}`);
    };

    const handleCompassRotateMove = useCallback((e: PointerEvent) => {
        if (!compassRotateDrag.current.active) return;
        const p = toWS(e);
        const mouseAngle = Math.atan2(p.y - pinPos.y, p.x - pinPos.x) * (180 / Math.PI);
        const newAngle = mouseAngle + compassRotateDrag.current.angleOffset;
        setCompassAngle(newAngle);

        const radiusPx = dist(pinPos, pencilPos);
        const rad = (newAngle * Math.PI) / 180;
        const cp = { x: pinPos.x + radiusPx * Math.cos(rad), y: pinPos.y + radiusPx * Math.sin(rad) };
        setPencilPos(cp);
        setCurPath(p => p + ` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
        // Drawing with the head counts towards the full turn, like drawing with the pencil.
        if (phase === 'draw' && lastAngRef.current !== null) {
            let da = rad - lastAngRef.current;
            while (da > Math.PI) da -= 2 * Math.PI;
            while (da < -Math.PI) da += 2 * Math.PI;
            setSweepTotal(s => s + Math.abs(da) * 180 / Math.PI);
        }
        lastAngRef.current = rad;
    }, [pinPos, pencilPos, phase]);

    const handleCompassRotateUp = useCallback(() => {
        if (!compassRotateDrag.current.active) return;
        compassRotateDrag.current.active = false;
        lastAngRef.current = null;
        setCurPath(p => {
            if (p) setPaths(prev => [...prev, p]);
            return '';
        });
        if (phase === 'draw' && sweepTotal >= 340) setPhase('calculate');
    }, [phase, sweepTotal]);

    useEffect(() => {
        window.addEventListener('pointermove', handleCompassRotateMove);
        window.addEventListener('pointerup', handleCompassRotateUp);
        window.addEventListener('pointercancel', handleCompassRotateUp);
        return () => {
            window.removeEventListener('pointermove', handleCompassRotateMove);
            window.removeEventListener('pointerup', handleCompassRotateUp);
            window.removeEventListener('pointercancel', handleCompassRotateUp);
        };
    }, [handleCompassRotateMove, handleCompassRotateUp]);

    function toWS(e:{clientX:number,clientY:number}) {
        const r = wsRef.current!.getBoundingClientRect();
        return {x: e.clientX-r.left, y: e.clientY-r.top};
    }

    /* compute spread in px from pin and pencil positions */
    const spreadPx = dist(pinPos, pencilPos);
    const radiusDisplay = phase==='measure'? snapR(spreadPx) : radiusCm;
    const area = Math.PI * radiusDisplay**2;

    /* is a point on the ruler? (works at any ruler angle; x is measured from the ruler's left edge) */
    const checkPointOnRuler = (pp: Pt, yTol: number, minX: number) => {
        const local = toRulerLocal(pp, rulerPos, rulerAngle);
        return Math.abs(local.y) <= yTol && local.x >= minX && local.x <= RULER_W;
    };
    const pencilOnRuler = (pp: Pt) => checkPointOnRuler(pp, RULER_H/2 + 20, 10);

    /* Move a point onto the ruler's centre line (the reading line), keeping its position along the ruler. */
    const projectOntoRuler = (pp: Pt, minLocalX: number): Pt => {
        const local = toRulerLocal(pp, rulerPos, rulerAngle);
        const along = Math.max(local.x, minLocalX) - RULER_ZERO_X;
        const a = (rulerAngle * Math.PI) / 180;
        const z = rulerZero(rulerPos);
        return { x: z.x + along * Math.cos(a), y: z.y + along * Math.sin(a) };
    };

    /* pointer events on the workspace: compass needle and pencil (the ruler handles its own) */
    const onDown = useCallback((e: RPE<HTMLDivElement>) => {
        if(isAutoAnimating) return;
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        const pos = toWS(e);
        const t = (e.target as HTMLElement);
        const who = t.closest('[data-who]')?.getAttribute('data-who') as typeof dragRef.current.who;
        if(!who) {
            // Double-click / double-tap on the paper marks a point (A, B, C...).
            if (isDoubleTap(lastClickRef, e)) {
                setMarkedPoints(prev => [...prev, {x: pos.x, y: pos.y, label: String.fromCharCode(65 + prev.length)}]);
            }
            return;
        }
        e.preventDefault();
        capturePointer(wsRef.current, e.pointerId);

        if(who==='pencil' && phase==='draw') {
            drawingRef.current = true;
            const ang = Math.atan2(pos.y-pinPos.y, pos.x-pinPos.x);
            lastAngRef.current = ang;
            const r = radiusCm*PIX_PER_CM;
            const cp = {x: pinPos.x+Math.cos(ang)*r, y: pinPos.y+Math.sin(ang)*r};
            setPencilPos(cp);
            setCurPath(`M ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
            dragRef.current = {who:'pencil', ox:0, oy:0};
            return;
        }

        dragRef.current = {who, ox: pos.x-(who==='pin'?pinPos.x:pencilPos.x),
                                oy: pos.y-(who==='pin'?pinPos.y:pencilPos.y)};
    }, [phase, pinPos, pencilPos, radiusCm, isAutoAnimating]);

    const onMove = useCallback((e: RPE<HTMLDivElement>) => {
        if(isAutoAnimating) return;
        const {who,ox,oy} = dragRef.current;
        if(!who) return;
        e.preventDefault();
        const pos = toWS(e);
        const wsRect = wsRef.current!.getBoundingClientRect();
        const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(val, max));

        if(who==='pin') {
            let np = {x:pos.x-ox, y:pos.y-oy};
            np.x = clamp(np.x, 20, wsRect.width - 20);
            np.y = clamp(np.y, 250, wsRect.height - 20);
            // Needle snaps to the ruler's 0 cm mark, or onto a marked point.
            const zeroMark = rulerZero(rulerPos);
            const mark = markedPoints.find(m => dist(np, m) < NEEDLE_SNAP);
            if(dist(np, zeroMark) < 20) np = { ...zeroMark };
            else if(mark) np = { x: mark.x, y: mark.y };
            const ang = Math.atan2(pencilPos.y-pinPos.y, pencilPos.x-pinPos.x);
            const r = dist(pinPos,pencilPos);
            setPinPos(np);
            setPencilPos({x:np.x+Math.cos(ang)*r, y:np.y+Math.sin(ang)*r});
            return;
        }

        if(who==='pencil') {
            if(phase==='draw' && drawingRef.current) {
                const r = radiusCm*PIX_PER_CM;
                const dx=pos.x-pinPos.x, dy=pos.y-pinPos.y;
                const d=Math.sqrt(dx*dx+dy*dy)||r;
                const cp = {x:pinPos.x+dx/d*r, y:pinPos.y+dy/d*r};
                setPencilPos(cp);
                const ang = Math.atan2(dy,dx);
                if(lastAngRef.current!==null){
                    let da=ang-lastAngRef.current;
                    while(da>Math.PI) da-=2*Math.PI;
                    while(da<-Math.PI) da+=2*Math.PI;
                    setSweepTotal(p=>p+Math.abs(da)*180/Math.PI);
                }
                lastAngRef.current=ang;
                setCurPath(p=>p+` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
                setCompassAngle(ang * 180 / Math.PI);
            } else if(phase==='measure') {
                let np = {x:pos.x-ox, y:pos.y-oy};
                np.x = clamp(np.x, 20, wsRect.width - 20);
                np.y = clamp(np.y, 250, wsRect.height - 20);
                /* near the ruler: put the pencil tip on the ruler's reading line, never left of the needle */
                if(pencilOnRuler(np)){
                    np = projectOntoRuler(np, toRulerLocal(pinPos, rulerPos, rulerAngle).x);
                }
                setPencilPos(np);
                setCompassAngle(Math.atan2(np.y - pinPos.y, np.x - pinPos.x) * 180 / Math.PI);
            }
            return;
        }
    }, [phase, pinPos, pencilPos, rulerPos, rulerAngle, radiusCm, isAutoAnimating, markedPoints]);

    const onUp = useCallback((e: RPE<HTMLDivElement>) => {
        const {who} = dragRef.current;
        releasePointer(wsRef.current, e.pointerId);
        if(who==='pencil' && phase==='draw' && drawingRef.current){
            drawingRef.current=false;
            if(curPath) { setPaths(p=>[...p,curPath]); setCurPath(''); }
            if(sweepTotal>=340){ setPhase('calculate'); }
        }
        dragRef.current={who:null,ox:0,oy:0};
    }, [phase, curPath, sweepTotal]);

    /* Auto 360° smooth animated draw sweep */
    const startAutoDraw = () => {
        if(phase!=='draw' || isAutoAnimating) return;
        setIsAutoAnimating(true);
        setSweepTotal(0);
        setPaths([]);

        const r = radiusCm * PIX_PER_CM;
        const startAng = Math.atan2(pencilPos.y - pinPos.y, pencilPos.x - pinPos.x);
        const totalSteps = 120; // 2 seconds animation at 60fps
        let currentStep = 0;

        let pathPoints = `M ${(pinPos.x + Math.cos(startAng) * r).toFixed(1)} ${(pinPos.y + Math.sin(startAng) * r).toFixed(1)}`;
        setCurPath(pathPoints);

        const step = () => {
            currentStep++;
            const t = currentStep / totalSteps;
            const currentAng = startAng + t * (2 * Math.PI);

            const cp = {
                x: pinPos.x + Math.cos(currentAng) * r,
                y: pinPos.y + Math.sin(currentAng) * r
            };
            setPencilPos(cp);
            pathPoints += ` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`;
            setCurPath(pathPoints);
            setSweepTotal(t * 360);

            if (currentStep < totalSteps) {
                requestAnimationFrame(step);
            } else {
                setPaths([pathPoints]);
                setCurPath('');
                setSweepTotal(360);
                setPhase('calculate');
                setIsAutoAnimating(false);
            }
        };

        requestAnimationFrame(step);
    };

    const spreadPxDisplay = radiusCm>0 ? radiusCm*PIX_PER_CM : spreadPx;
    const pinToRuler = checkPointOnRuler(pinPos, RULER_H/2 + 20, 0);
    const showConfirm = phase==='measure' && snapR(spreadPx)>=0.5 && pencilOnRuler(pencilPos) && pinToRuler;

    /* steps */
    const stepsInfo = [
        {id:1, label:'Place compass pin on 0cm mark of ruler and drag the pencil tip to measure your desired radius.'},
        {id:2, label:'Mark the centre of the circle.'},
        {id:3, label:'Place the compass pin on the mark and drag the pencil to draw the circle.'},
        {id:4, label:'Record your radius.'},
        {id:5, label:'Calculate the area using the formula A = π × r².'},
    ];
    const stepActive = phase==='measure'? (showConfirm?2:1) : phase==='draw'?3:5;

    return (
        <div className="relative select-none flex flex-col flex-1 h-full min-h-[850px]">
            <div className="flex flex-col lg:flex-row gap-0 items-stretch flex-1">
                {/* LEFT: Steps */}
                <div className="w-full lg:w-72 flex-shrink-0 space-y-4">
                    <div className="bg-white rounded-none p-6 h-full flex flex-col">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            Procedure
                        </h3>
                        <ul className="space-y-4 text-sm text-slate-600 leading-relaxed flex-1">
                            {stepsInfo.map((s,i)=>(
                                <li key={s.id} className="flex gap-3 transition-opacity duration-300" style={{ opacity: stepActive<s.id?.5:1 }}>
                                    <span className="text-black font-bold">{i+1}.</span>
                                    <span style={{ color: stepActive===s.id?'#c2410c':'#475569', fontWeight: stepActive===s.id?600:400 }}>{s.label}</span>
                                </li>
                            ))}
                        </ul>

                        {phase==='done'&&(
                            <div className="bg-emerald-50 border border-emerald-200 rounded-none p-3 mt-4">
                                <p className="m-0 mb-1 font-bold text-emerald-600 text-sm">✓ Circle Complete!</p>
                                <p className="m-0 text-xs text-emerald-700">r = {radiusCm} cm<br/>A = {area.toFixed(2)} cm²</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* CENTER: Workspace */}
                <div className="flex-1 w-full flex flex-col min-h-[780px]">
                    <div ref={wsRef}
                        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                        className="rounded-none relative overflow-hidden border border-slate-200 shadow-inner flex-1"
                        style={{
                            cursor:'default',
                            touchAction:'none',
                            backgroundColor:'#f8fffc',
                            backgroundImage:[
                                'linear-gradient(rgba(0,97,168,0.25) 1px, transparent 1px)',
                                'linear-gradient(90deg, rgba(0,97,168,0.25) 1px, transparent 1px)',
                                'linear-gradient(rgba(0,97,168,0.08) 1px, transparent 1px)',
                                'linear-gradient(90deg, rgba(0,97,168,0.08) 1px, transparent 1px)'
                            ].join(','),
                            backgroundSize:'100px 100px, 100px 100px, 20px 20px, 20px 20px',
                            backgroundPosition:'-1px -1px, -1px -1px, -1px -1px, -1px -1px'
                        }}>

                    {/* Reset Layout Button */}
                    <div className="absolute top-4 left-4 flex gap-2 z-50">
                        <button
                            onClick={handleReset}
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

                    {/* Ink layer + marked points */}
                    <svg style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:5}}>
                        {paths.map((p,i)=><path key={i} d={p} fill="none" stroke="#1d4ed8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>)}
                        {curPath&&<path d={curPath} fill="none" stroke="#1d4ed8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>}
                        {markedPoints.map((pt,i) => (
                            <g key={i}>
                                <circle cx={pt.x} cy={pt.y} r={5} fill="#ef4444" stroke="#fff" strokeWidth={1.5}/>
                                <text x={pt.x+8} y={pt.y-6} fontSize={12} fontWeight={700} fill="#ef4444">{pt.label}</text>
                            </g>
                        ))}
                    </svg>

                    {/* Ruler */}
                    <RulerInstrument
                        pos={rulerPos}
                        angle={rulerAngle}
                        onPosChange={setRulerPos}
                        onAngleChange={setRulerAngle}
                        getContainer={() => wsRef.current}
                        zIndex={10}
                    />

                    {/* Compass – positioned so pin tip aligns with pinPos */}
                    {(() => {
                        // Replicate CompassSVG geometry to find pin tip offset in SVG space
                        const legLength = 200;
                        const pxR = spreadPxDisplay;
                        const clamped = Math.min(pxR, legLength * 1.8);
                        const half = clamped / 2;
                        const h = Math.sqrt(Math.max(0, legLength * legLength - half * half));
                        const svgW = Math.max(300, clamped + 100);
                        const cX = svgW / 2;
                        const topY = 50;
                        // Pin tip in SVG space: (cX - half, topY + h)
                        // We want that point at pinPos on screen
                        const left = pinPos.x - (cX - half);
                        const top  = pinPos.y - (topY + h);
                        
                        return (
                            <div style={{position:'absolute', left, top, zIndex:15, pointerEvents:'none'}}>
                                <CompassSVG 
                                    radius={spreadPxDisplay / PIX_PER_CM} 
                                    pixelsPerCm={PIX_PER_CM}
                                    rotation={compassAngle}
                                    onRotatePointerDown={handleCompassRotatePointerDown}
                                />
                            </div>
                        );
                    })()}

                    {/* Glowing tactile hotspots overlaying the compass */}
                    {(() => {
                        const legLength = 200;
                        const pxR = spreadPxDisplay;
                        const clamped = Math.min(pxR, legLength * 1.8);
                        const half = clamped / 2;
                        const h = Math.sqrt(Math.max(0, legLength * legLength - half * half));
                        const rotRad = Math.atan2(pencilPos.y - pinPos.y, pencilPos.x - pinPos.x);

                        // Calculate hinge, top handle, and auto-draw badge coordinates
                        const compA = (compassAngle * Math.PI) / 180;
                        // Use the exact rotation logic from the SVG pivot (centerX - half, topY + h)
                        // Vector from pivot to "between legs" point
                        const localX = half;
                        const localY = -90; 
                        
                        const topHandleX = pinPos.x + (localX * Math.cos(compA) - localY * Math.sin(compA));
                        const topHandleY = pinPos.y + (localX * Math.sin(compA) + localY * Math.cos(compA));

                        // Auto-draw button stays a bit higher
                        const adY = -35;
                        const autoDrawX = pinPos.x + (localX * Math.cos(compA) - adY * Math.sin(compA));
                        const autoDrawY = pinPos.y + (localX * Math.sin(compA) + adY * Math.cos(compA));

                        return (
                            <>

                                {/* Top Handle Drag Grip (moves compass) */}
                                {!isAutoAnimating && (
                                    <div
                                        data-who="pin"
                                        style={{
                                            position: 'absolute',
                                            left: topHandleX - 30,
                                            top: topHandleY - 10,
                                            width: 60,
                                            height: 20,
                                            borderRadius: 0,
                                            background: 'rgba(30, 41, 59, 0.95)',
                                            border: '1px solid #64748b',
                                            color: '#cbd5e1',
                                            fontSize: 8,
                                            fontWeight: 'bold',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 2,
                                            cursor: 'grab',
                                            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                            zIndex: 30,
                                        }}
                                        title="Drag here to move the compass"
                                    >
                                        <span>✥ Move</span>
                                    </div>
                                )}

                                {/* Pin Needle point indicator (at pinPos) */}
                                {!isAutoAnimating && (
                                    <div
                                        data-who="pin"
                                        style={{
                                            position: 'absolute',
                                            left: pinPos.x - 12,
                                            top: pinPos.y - 12,
                                            width: 24,
                                            height: 24,
                                            borderRadius: '50%',
                                            background: 'transparent',
                                            cursor: 'crosshair',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            zIndex: 30,
                                        }}
                                        title="Compass Pin (Center of Circle)"
                                    />
                                )}

                                {/* Pencil lead tip target (at pencilPos) */}
                                {!isAutoAnimating && (
                                    <div
                                        data-who="pencil"
                                        style={{
                                            position: 'absolute',
                                            left: pencilPos.x - 14,
                                            top: pencilPos.y - 14,
                                            width: 28,
                                            height: 28,
                                            borderRadius: '50%',
                                            background: 'transparent',
                                            cursor: phase === 'draw' ? 'crosshair' : 'ew-resize',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            zIndex: 30,
                                        }}
                                        title={phase === 'draw' ? 'Drag directly here to draw circle' : 'Drag pencil to adjust radius'}
                                    />
                                )}
                            </>
                        );
                    })()}

                    {/* Radius reading label (when measuring) */}
                    {phase==='measure' && pencilOnRuler(pencilPos) && snapR(spreadPx)>0 && (
                        <div style={{position:'absolute',left:pencilPos.x+12,top:pencilPos.y-28,background:'#fff',border:'1.5px solid #3b82f6',borderRadius:0,padding:'2px 8px',fontSize:12,fontWeight:700,color:'#1d4ed8',zIndex:25,pointerEvents:'none'}}>
                            r = {snapR(spreadPx).toFixed(1)} cm
                        </div>
                    )}

                    {/* Confirm radius button */}
                    {showConfirm && (
                        <div style={{position:'absolute',bottom:20,left:'50%',transform:'translateX(-50%)',zIndex:30}}>
                            <button onClick={() => {
                                const r = snapR(dist(pinPos,pencilPos));
                                if(r<0.5) return;
                                setRadiusCm(r);
                                setPhase('draw');
                                setSweepTotal(0);
                                setPaths([]); setCurPath('');
                            }}
                                style={{padding:'10px 28px',background:'#f97316',color:'#fff',border:'none',borderRadius:'0.5rem',fontWeight:700,fontSize:14,cursor:'pointer',boxShadow:'0 4px 14px rgba(249,115,22,.35)'}}>
                                Confirm Radius ({snapR(spreadPx).toFixed(1)} cm) →
                            </button>
                        </div>
                    )}

                    {/* Draw hint */}
                    {phase==='draw' && sweepTotal<340 && (
                        <div style={{position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',background:'rgba(255,255,255,.9)',backdropFilter:'blur(4px)',border:'1.5px solid #e2e8f0',borderRadius:0,padding:'6px 16px',fontSize:12,fontWeight:600,color:'#475569',zIndex:25,pointerEvents:'none',whiteSpace:'nowrap'}}>
                            ✏️ Drag the pencil handle around the pin to draw the circle ({Math.min(100,Math.round(sweepTotal/340*100))}%)
                        </div>
                    )}

                    {phase==='done' && (
                        <div style={{position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',background:'#f0fdf4',border:'1.5px solid #86efac',borderRadius:0,padding:'6px 16px',fontSize:13,fontWeight:700,color:'#16a34a',zIndex:25,pointerEvents:'none',whiteSpace:'nowrap'}}>
                            ✓ Circle drawn! r = {radiusCm} cm
                        </div>
                    )}
                    </div>
                </div>

                {/* RIGHT: CalcPanel */}
                <CalcPanel radius={radiusDisplay} area={area} phase={phase} setPhase={setPhase} markDone={markDone} />
            </div>
            <div className="mt-auto">{navBtn}</div>
        </div>
    );
}
