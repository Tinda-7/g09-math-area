import { useState, useRef, useCallback, useEffect, PointerEvent as RPE } from 'react';
import { CommonProps } from '../types';
import RulerInstrument from './instruments/RulerInstrument';
import {
    PX_PER_CM as PIX_PER_CM, RULER_ZERO_X, Pt,
    angleDeg, capturePointer, dist, isDoubleTap, onRuler, releasePointer, rulerEdgePoint, rulerZero, TapMemo, toRulerLocal,
} from './instruments/geometry';
import {
    CompassView, DRAW_START_THRESHOLD, compassPartAt, pointAt, resizeGain, resizedRadius, rotatedAngle,
} from './instruments/Compass';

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
        setCompassFlipped(false);
        setPaths([]);
        setCurPath('');
        setSweepTotal(0);
        setMarkedPoints([]);
        lastClickRef.current = null;
    };

    /*
     * Compass drag, with the Grade 8 parts: needle leg (or anywhere on the compass) = move,
     * pencil leg or wheel = open/close, black head = turn and draw, green handle = turn only,
     * double-click / double-tap = flip. Once the radius is confirmed ('draw' phase) the
     * pencil leg draws instead of resizing, so the confirmed radius can't be knocked off.
     */
    type Drag =
        | { mode: 'move'; ox: number; oy: number }
        | { mode: 'resize'; startR: number; axis: number; start: Pt; gain: number }
        | { mode: 'turn'; draw: boolean; startPhi: number; startPointer: number; start: Pt }
        | { mode: 'draw' };
    const dragRef = useRef<Drag | null>(null);
    const compassTapRef = useRef<TapMemo>(null);
    const lastAngRef = useRef<number|null>(null);
    const drawingRef = useRef(false);
    const [compassFlipped, setCompassFlipped] = useState(false);
    const [compassLabel, setCompassLabel] = useState(false);
    const [snapRing, setSnapRing] = useState<Pt|null>(null);

    function toWS(e:{clientX:number,clientY:number}) {
        const r = wsRef.current!.getBoundingClientRect();
        return {x: e.clientX-r.left, y: e.clientY-r.top};
    }

    /* compute spread in px from pin and pencil positions */
    const spreadPx = dist(pinPos, pencilPos);
    const radiusDisplay = phase==='measure'? snapR(spreadPx) : radiusCm;
    const area = Math.PI * radiusDisplay**2;

    /* is a point on the ruler, or just outside its measuring edge? (any ruler angle) */
    const checkPointOnRuler = (pp: Pt, tol: number, minX: number) => onRuler(toRulerLocal(pp, rulerPos, rulerAngle), tol, minX);
    const pencilOnRuler = (pp: Pt) => checkPointOnRuler(pp, 20, 10);

    /* Put a point on the ruler's measuring edge, keeping its position along the ruler. */
    const projectOntoRuler = (pp: Pt, minLocalX: number): Pt =>
        rulerEdgePoint(rulerPos, rulerAngle, Math.max(toRulerLocal(pp, rulerPos, rulerAngle).x, minLocalX) - RULER_ZERO_X);

    /* Start drawing the circle from the pencil's current position. */
    const beginDraw = (tip: Pt) => {
        drawingRef.current = true;
        lastAngRef.current = Math.atan2(tip.y-pinPos.y, tip.x-pinPos.x);
        setCurPath(`M ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`);
        setCompassLabel(true);
    };

    /* Move the pencil round the needle towards `pos`, drawing and counting the sweep. */
    const drawTowards = (pos: Pt) => {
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
    };

    const onDown = useCallback((e: RPE<HTMLDivElement>) => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        const pos = toWS(e);
        const part = compassPartAt(pos, pinPos, pencilPos, compassFlipped, e.pointerType !== 'mouse');
        if(!part) {
            // Double-click / double-tap on the paper marks a point (A, B, C...).
            if (isDoubleTap(lastClickRef, e)) {
                setMarkedPoints(prev => [...prev, {x: pos.x, y: pos.y, label: String.fromCharCode(65 + prev.length)}]);
            }
            return;
        }
        e.preventDefault();
        capturePointer(wsRef.current, e.pointerId);

        if (isDoubleTap(compassTapRef, e)) {
            // Flip: the needle and pencil swap places, as in Grade 8.
            dragRef.current = null;
            setPinPos(pencilPos);
            setPencilPos(pinPos);
            setCompassFlipped(f => !f);
            return;
        }

        const phi = angleDeg(pinPos, pencilPos);
        if ((part === 'pencil' || part === 'wheel') && phase === 'measure') {
            dragRef.current = { mode: 'resize', startR: spreadPx, axis: phi, start: pos,
                gain: resizeGain(part, pos, pinPos, pencilPos, compassFlipped) };
            setCompassLabel(true);
        } else if (part === 'pencil' && phase === 'draw') {
            dragRef.current = { mode: 'draw' };
            beginDraw(pencilPos);
        } else if (part === 'handle' || part === 'silent-rotate') {
            dragRef.current = { mode: 'turn', draw: part === 'handle' && phase === 'draw', startPhi: phi,
                startPointer: angleDeg(pinPos, pos), start: pos };
        } else if (part === 'needle' || part === 'move') {
            dragRef.current = { mode: 'move', ox: pos.x - pinPos.x, oy: pos.y - pinPos.y };
        }
    }, [phase, pinPos, pencilPos, spreadPx, radiusCm, compassFlipped]);

    const onMove = useCallback((e: RPE<HTMLDivElement>) => {
        const d = dragRef.current;
        if(!d) return;
        e.preventDefault();
        const pos = toWS(e);
        const wsRect = wsRef.current!.getBoundingClientRect();
        const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(val, max));

        if(d.mode === 'move') {
            let np = {x: clamp(pos.x-d.ox, 20, wsRect.width - 20), y: clamp(pos.y-d.oy, 20, wsRect.height - 20)};
            // Needle snaps to the ruler's 0 cm mark, or onto a marked point.
            const zeroMark = rulerZero(rulerPos);
            const mark = markedPoints.find(m => dist(np, m) < NEEDLE_SNAP);
            let snapped: Pt | null = null;
            if(dist(np, zeroMark) < 20) snapped = { ...zeroMark };
            else if(mark) snapped = { x: mark.x, y: mark.y };
            if (snapped) np = snapped;
            setSnapRing(snapped);
            setPinPos(np);
            setPencilPos({x: np.x + pencilPos.x - pinPos.x, y: np.y + pencilPos.y - pinPos.y});
            return;
        }

        if(d.mode === 'resize') {
            const r = resizedRadius(d.startR, d.axis, d.start, pos, d.gain);
            let np = pointAt(pinPos, r, d.axis);
            /* near the ruler: the pencil tip lands on the measuring edge, never left of the needle */
            if(pencilOnRuler(np)) np = projectOntoRuler(np, toRulerLocal(pinPos, rulerPos, rulerAngle).x);
            setPencilPos(np);
            return;
        }

        if(d.mode === 'draw') { drawTowards(pos); return; }

        if(d.mode === 'turn') {
            const phi = rotatedAngle(d.startPhi, d.startPointer, pinPos, pos);
            if (phi === null) return;
            const tip = pointAt(pinPos, spreadPx, phi);
            if (d.draw) {
                // The pencil touches the paper once the head has really turned.
                if (!drawingRef.current) {
                    if (dist(pos, d.start) < DRAW_START_THRESHOLD) return;
                    beginDraw(pencilPos);
                }
                drawTowards(tip);
            } else {
                setPencilPos(tip);
            }
        }
    }, [phase, pinPos, pencilPos, rulerPos, rulerAngle, radiusCm, spreadPx, markedPoints]);

    const onUp = useCallback((e: RPE<HTMLDivElement>) => {
        releasePointer(wsRef.current, e.pointerId);
        if(drawingRef.current){
            drawingRef.current=false;
            lastAngRef.current=null;
            if(curPath) { setPaths(p=>[...p,curPath]); setCurPath(''); }
            if(phase==='draw' && sweepTotal>=340){ setPhase('calculate'); }
        }
        dragRef.current=null;
        setCompassLabel(false);
        setSnapRing(null);
    }, [phase, curPath, sweepTotal]);


    const pinToRuler = checkPointOnRuler(pinPos, 20, 0);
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

                    {/* Compass (Grade 8 drawing); the workspace handlers pick its parts */}
                    <CompassView
                        pin={pinPos}
                        pencil={pencilPos}
                        flipped={compassFlipped}
                        label={compassLabel ? `r = ${(spreadPx / PIX_PER_CM).toFixed(1)} cm` : null}
                        snap={snapRing}
                    />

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
                            ✏️ Drag the pencil leg or the black head round the needle to draw the circle ({Math.min(100,Math.round(sweepTotal/340*100))}%)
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
