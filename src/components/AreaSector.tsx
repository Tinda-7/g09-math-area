import { useState, useRef, useCallback, useEffect, PointerEvent as RPE } from 'react';
import { CommonProps } from '../types';
import ProtractorSVG, { PROTRACTOR_BOX, PROTRACTOR_GRIP } from './visualizations/ProtractorSVG';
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

type Phase = 'measure' | 'draw' | 'measure_angle' | 'done';

/* ── CalcPanel ── */
function CalcPanel({
    radiusCm,
    actualAngle,
    phase,
    setPhase,
    markDone
}: {
    radiusCm: number;
    actualAngle: number;
    phase: Phase;
    setPhase: (p: Phase) => void;
    markDone: (s: string) => void;
}) {
    const [radiusInp, setRadiusInp] = useState('');
    const [angleInp, setAngleInp] = useState('');
    const [areaInp, setAreaInp] = useState('');

    const [feedback, setFeedback] = useState<{
        radius: boolean | null;
        angle: boolean | null;
        area: boolean | null;
        message: string;
    }>({ radius: null, angle: null, area: null, message: '' });

    useEffect(() => {
        if (phase === 'measure' || phase === 'draw') {
            setRadiusInp('');
            setAngleInp('');
            setAreaInp('');
            setFeedback({ radius: null, angle: null, area: null, message: '' });
        }
    }, [phase]);

    const verify = () => {
        const rVal = parseFloat(radiusInp);
        const aVal = parseFloat(angleInp);
        const areaVal = parseFloat(areaInp);

        if (isNaN(rVal) || isNaN(aVal) || isNaN(areaVal)) {
            setFeedback(f => ({ ...f, message: 'Please fill in all three fields with numbers.' }));
            return;
        }

        const isRadiusCorrect = Math.abs(rVal - radiusCm) <= 0.2;
        const isAngleCorrect = Math.abs(aVal - actualAngle) <= 3;

        // Mathematically correct area based on their entered dimensions
        const expectedArea = (aVal / 360) * Math.PI * (rVal ** 2);
        const isAreaCorrect = Math.abs(areaVal - expectedArea) <= 0.5;

        const allCorrect = isRadiusCorrect && isAngleCorrect && isAreaCorrect;

        setFeedback({
            radius: isRadiusCorrect,
            angle: isAngleCorrect,
            area: isAreaCorrect,
            message: allCorrect
                ? 'Excellent! All measurements and calculations are correct!'
                : !isRadiusCorrect
                ? 'Check your radius measurement with the ruler.'
                : !isAngleCorrect
                ? 'Check your angle measurement with the protractor.'
                : 'Your measurements are correct, but the area calculation is incorrect. Formula: (θ/360) × π × r².'
        });

        if (allCorrect) {
            setPhase('done');
            markDone('sector-area');
        }
    };

    const blue = '#0061a8';
    const disabled = phase === 'measure' || phase === 'draw';

    return (
        <div style={{width:250,flexShrink:0,borderRadius:0,overflow:'hidden',boxShadow:'0 4px 24px rgba(0,0,0,.13)',background:'#fff',display:'flex',flexDirection:'column'}}>
            <div style={{background:blue,padding:'12px 16px',color:'#fff',height:96,display:'flex',flexDirection:'column',justifyContent:'center'}}>
                <p style={{fontSize:10,fontWeight:700,letterSpacing:'1.5px',opacity:.85,margin:'0 0 4px'}}>FORMULA</p>
                <p style={{fontSize:15,fontWeight:800,margin:'0 0 4px'}}>Area = (θ/360) × π × r²</p>
                <p style={{fontSize:11,opacity:.8,margin:0}}>π ≈ 3.1416</p>
            </div>
            <div style={{padding:14,display:'flex',flexDirection:'column',gap:12}}>
                {/* 1. Radius Input */}
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>1. MEASURED RADIUS (r)</p>
                    <div style={{display:'flex', alignItems:'center', gap:6}}>
                        <div style={{position:'relative', flex:1}}>
                            <input
                                type="text"
                                value={radiusInp}
                                onChange={e => { setRadiusInp(e.target.value); setFeedback(f => ({ ...f, radius: null })); }}
                                disabled={disabled || phase === 'done'}
                                placeholder={disabled ? 'Locked' : 'e.g. 4.5'}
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

                {/* 2. Angle Input */}
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>2. MEASURED ANGLE (θ)</p>
                    <div style={{display:'flex', alignItems:'center', gap:6}}>
                        <div style={{position:'relative', flex:1}}>
                            <input
                                type="text"
                                value={angleInp}
                                onChange={e => { setAngleInp(e.target.value); setFeedback(f => ({ ...f, angle: null })); }}
                                disabled={disabled || phase === 'done'}
                                placeholder={disabled ? 'Locked' : 'e.g. 120'}
                                style={{
                                    width:'100%', boxSizing:'border-box', border:`1.5px solid ${feedback.angle === null ? '#e2e8f0' : feedback.angle ? '#22c55e' : '#ef4444'}`,
                                    borderRadius:0, padding:'7px 10px', fontSize:13, outline:'none'
                                }}
                            />
                            <span style={{position:'absolute', right:10, top:8, color:'#94a3b8', fontSize:11}}>°</span>
                        </div>
                        {feedback.angle !== null && (
                            <span style={{fontSize:16}}>{feedback.angle ? '✅' : '❌'}</span>
                        )}
                    </div>
                </div>

                {/* 3. Area Input */}
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>3. CALCULATED AREA (A)</p>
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
                            <span style={{position:'absolute', right:10, top:8, color:'#94a3b8', fontSize:11}}>cm²</span>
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
                        color: feedback.radius && feedback.angle && feedback.area ? '#16a34a' : '#ef4444',
                        background: feedback.radius && feedback.angle && feedback.area ? '#f0fdf4' : '#fef2f2',
                        border: `1px solid ${feedback.radius && feedback.angle && feedback.area ? '#bbf7d0' : '#fecaca'}`,
                    }}>
                        {feedback.message}
                    </div>
                )}

                <button onClick={verify} disabled={disabled || phase === 'done' || !radiusInp || !angleInp || !areaInp}
                    style={{
                        padding:'10px', borderRadius:0, border:'none', fontWeight:700, fontSize:13,
                        cursor: disabled || phase === 'done' || !radiusInp || !angleInp || !areaInp ? 'not-allowed' : 'pointer',
                        background: disabled || phase === 'done' ? '#e2e8f0' : feedback.radius && feedback.angle && feedback.area ? '#22c55e' : '#0ea5e9',
                        color: disabled || phase === 'done' ? '#94a3b8' : '#fff', transition:'all .2s'
                    }}>
                    {phase === 'done' ? '✓ Verified!' : 'Verify Results'}
                </button>
            </div>
        </div>
    );
}

/* ── Main Component ── */
export default function AreaSector({ markDone, navBtn }: CommonProps) {
    const wsRef = useRef<HTMLDivElement>(null);

    const [rulerPos,  setRulerPos]  = useState({x:60, y:710});
    const [rulerAngle, setRulerAngle] = useState(0);
    const [pinPos,    setPinPos]    = useState({x:200,y:350});
    const [sectorCenter, setSectorCenter] = useState<{x:number,y:number}|null>(null);
    const [pencilPos, setPencilPos] = useState({x:380,y:350});
    const [radiusCm,  setRadiusCm]  = useState(0);
    const [actualAngle, setActualAngle] = useState(0);
    const [phase,     setPhase]     = useState<Phase>('measure');
    const [isAutoAnimating, setIsAutoAnimating] = useState(false);

    const [paths,       setPaths]       = useState<string[]>([]);
    const [curPath,     setCurPath]     = useState('');
    const [sweepTotal,  setSweepTotal]  = useState(0);
    const [markedPoints, setMarkedPoints] = useState<{x:number;y:number;label:string}[]>([]);

    const handleReset = () => {
        setRulerPos({x:60, y:710});
        setRulerAngle(0);
        setPinPos({x:200,y:350});
        setSectorCenter(null);
        setPencilPos({x:380,y:350});
        setRadiusCm(0);
        setActualAngle(0);
        setCompassFlipped(false);
        setPhase('measure');
        setPaths([]);
        setCurPath('');
        setSweepTotal(0);
        setMarkedPoints([]);
        setProtractorPos({x:760, y:330});
        setProtractorAngle(0);
        startAngRef.current = null;
        drawDirectionRef.current = 1;
        drawingRef.current = false;
        lastAngRef.current = null;
    };

    // Protractor states
    const [protractorPos, setProtractorPos] = useState({ x: 760, y: 330 });
    const [protractorAngle, setProtractorAngle] = useState(0);

    /*
     * Pointer drags on the workspace. Compass parts follow Grade 8: needle leg (or anywhere on
     * the compass) = move, pencil leg or wheel = open/close, black head = turn and draw, green
     * handle = turn only, double-click / double-tap = flip. Once the radius is confirmed ('draw')
     * the pencil leg draws instead of resizing. Protractor: middle grip moves, elsewhere rotates.
     */
    type Drag =
        | { mode: 'move'; ox: number; oy: number }
        | { mode: 'resize'; startR: number; axis: number; start: Pt; gain: number }
        | { mode: 'turn'; draw: boolean; startPhi: number; startPointer: number; start: Pt }
        | { mode: 'draw' }
        | { mode: 'protractor-move'; ox: number; oy: number }
        | { mode: 'protractor-turn'; offset: number };
    const dragRef = useRef<Drag | null>(null);
    const lastClickRef = useRef<TapMemo>(null);
    const compassTapRef = useRef<TapMemo>(null);
    const [compassFlipped, setCompassFlipped] = useState(false);
    const [compassLabel, setCompassLabel] = useState(false);
    const [snapRing, setSnapRing] = useState<Pt|null>(null);

    const lastAngRef = useRef<number|null>(null);
    const startAngRef = useRef<number|null>(null);
    const drawDirectionRef = useRef<number>(1);
    const drawingRef = useRef(false);

    function toWS(e:{clientX:number,clientY:number}) {
        const r = wsRef.current!.getBoundingClientRect();
        return {x: e.clientX-r.left, y: e.clientY-r.top};
    }

    const spreadPx = dist(pinPos, pencilPos);

    /* is a point on the ruler, or just outside its measuring edge? (any ruler angle) */
    const checkPointOnRuler = (pp: Pt, tol: number, minX: number) => onRuler(toRulerLocal(pp, rulerPos, rulerAngle), tol, minX);
    const pencilOnRuler = (pp: Pt) => checkPointOnRuler(pp, 20, 10);

    /* Put a point on the ruler's measuring edge, keeping its position along the ruler. */
    const projectOntoRuler = (pp: Pt, minLocalX: number): Pt =>
        rulerEdgePoint(rulerPos, rulerAngle, Math.max(toRulerLocal(pp, rulerPos, rulerAngle).x, minLocalX) - RULER_ZERO_X);

    /* Protractor middle grip (centre-relative, unrotated): drag here to move. */
    const onProtractorGrip = (p: Pt) => {
        const a = (-protractorAngle * Math.PI) / 180;
        const dx = p.x - protractorPos.x, dy = p.y - protractorPos.y;
        const lx = dx * Math.cos(a) - dy * Math.sin(a);
        const ly = dx * Math.sin(a) + dy * Math.cos(a);
        return Math.abs(lx) <= PROTRACTOR_GRIP.halfWidth && ly >= PROTRACTOR_GRIP.top && ly <= PROTRACTOR_GRIP.bottom;
    };

    /* Start drawing the sector from the pencil's current position. */
    const beginDraw = (tip: Pt) => {
        drawingRef.current = true;
        const ang = Math.atan2(tip.y-pinPos.y, tip.x-pinPos.x);
        lastAngRef.current = ang;
        if (startAngRef.current === null) {
            startAngRef.current = ang;
            drawDirectionRef.current = 1;
        }
        setCurPath(`M ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`);
        setCompassLabel(true);
    };

    /* Move the pencil round the needle towards `pos`, drawing; a full turn completes the sector. */
    const drawTowards = (pos: Pt) => {
        const r = radiusCm*PIX_PER_CM;
        let curA = Math.atan2(pos.y-pinPos.y, pos.x-pinPos.x);
        if(lastAngRef.current===null) return;
        let diff = curA - lastAngRef.current;
        if(diff>Math.PI) diff-=2*Math.PI;
        if(diff<-Math.PI) diff+=2*Math.PI;
        if (sweepTotal === 0 && Math.abs(diff) > 0.01) {
            drawDirectionRef.current = diff > 0 ? 1 : -1;
        }
        const addedSweep = Math.abs(diff*180/Math.PI);
        if(addedSweep <= 0.1) return;
        let newSweep = sweepTotal + addedSweep;
        if (newSweep >= 360) {
            // Limit free draw to 360 degrees
            newSweep = 360;
            curA = startAngRef.current! + drawDirectionRef.current * (360 * Math.PI / 180);
            setSweepTotal(newSweep);
            const cp = {x:pinPos.x+Math.cos(curA)*r, y:pinPos.y+Math.sin(curA)*r};
            setPencilPos(cp);
            setCurPath(p=>p+` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
            setActualAngle(360);
            setSectorCenter({...pinPos});
            setPhase('measure_angle');
            drawingRef.current = false;
            if(curPath) { setPaths(p=>[...p,curPath]); setCurPath(''); }
            return;
        }
        setSweepTotal(newSweep);
        lastAngRef.current = curA;
        const cp = {x:pinPos.x+Math.cos(curA)*r, y:pinPos.y+Math.sin(curA)*r};
        setPencilPos(cp);
        setCurPath(p=>p+` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
    };

    const onDown = useCallback((e: RPE<HTMLDivElement>) => {
        if(isAutoAnimating) return;
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        const pos = toWS(e);
        const part = compassPartAt(pos, pinPos, pencilPos, compassFlipped, e.pointerType !== 'mouse');
        const onProtractor = !part && !!(e.target as HTMLElement).closest('[data-who="protractor"]');
        if(!part && !onProtractor) {
            // Double-click / double-tap on the paper marks a point (A, B, C...).
            if (isDoubleTap(lastClickRef, e)) {
                setMarkedPoints(prev => [...prev, {x: pos.x, y: pos.y, label: String.fromCharCode(65 + prev.length)}]);
            }
            return;
        }
        e.preventDefault();
        capturePointer(wsRef.current, e.pointerId);

        if (onProtractor) {
            dragRef.current = onProtractorGrip(pos)
                ? { mode: 'protractor-move', ox: pos.x - protractorPos.x, oy: pos.y - protractorPos.y }
                : { mode: 'protractor-turn', offset: protractorAngle - angleDeg(protractorPos, pos) };
            return;
        }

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
    }, [phase, pinPos, pencilPos, spreadPx, protractorPos, protractorAngle, radiusCm, isAutoAnimating, compassFlipped]);

    const onMove = useCallback((e: RPE<HTMLDivElement>) => {
        if(isAutoAnimating) return;
        const d = dragRef.current;
        if(!d) return;
        e.preventDefault();
        const pos = toWS(e);
        const wsRect = wsRef.current!.getBoundingClientRect();
        const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(val, max));

        if(d.mode === 'protractor-turn') {
            setProtractorAngle(angleDeg(protractorPos, pos) + d.offset);
            return;
        }

        if(d.mode === 'protractor-move') {
            let nx = clamp(pos.x-d.ox, PROTRACTOR_BOX.cx, wsRect.width - PROTRACTOR_BOX.cx);
            let ny = clamp(pos.y-d.oy, PROTRACTOR_BOX.cy, wsRect.height - 12);
            // Snap to sector vertex (sectorCenter || pinPos) if very close
            const centerPoint = sectorCenter || pinPos;
            if (dist({x: nx, y: ny}, centerPoint) < 15) {
                nx = centerPoint.x;
                ny = centerPoint.y;
            }
            setProtractorPos({x:nx, y:ny});
            return;
        }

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

        if(d.mode === 'draw') { if (drawingRef.current) drawTowards(pos); return; }

        if(d.mode === 'turn') {
            const phi = rotatedAngle(d.startPhi, d.startPointer, pinPos, pos);
            if (phi === null) return;
            const tip = pointAt(pinPos, spreadPx, phi);
            if (d.draw) {
                // The pencil touches the paper once the head has really turned.
                if (!drawingRef.current) {
                    if (dist(pos, d.start) < DRAW_START_THRESHOLD || phase !== 'draw') return;
                    beginDraw(pencilPos);
                }
                drawTowards(tip);
            } else {
                setPencilPos(tip);
            }
        }
    }, [phase, pinPos, pencilPos, rulerPos, rulerAngle, radiusCm, spreadPx, isAutoAnimating, sweepTotal, curPath, sectorCenter, markedPoints, protractorPos]);

    const onUp = useCallback((e: RPE<HTMLDivElement>) => {
        releasePointer(wsRef.current, e.pointerId);
        if(phase==='draw' && drawingRef.current){
            drawingRef.current=false;
            if(curPath) { setPaths(p=>[...p,curPath]); setCurPath(''); }

            // Check if they drew a valid arc
            if (sweepTotal >= 10) {
                setActualAngle(Math.round(sweepTotal));
                setSectorCenter({...pinPos});
                setPhase('measure_angle');
            } else {
                // reset if too small
                setSweepTotal(0);
                setPaths([]); setCurPath('');
                startAngRef.current = null;
            }
        }
        dragRef.current=null;
        setCompassLabel(false);
        setSnapRing(null);
    }, [phase, curPath, sweepTotal, pinPos]);

    const startAutoDraw = () => {
        if(phase!=='draw' || isAutoAnimating) return;
        setIsAutoAnimating(true);
        setSweepTotal(0);
        setPaths([]);

        // Pick a random beautiful target angle to draw
        const randomAngles = [60, 75, 90, 120, 135, 150, 180, 210, 240, 270];
        const targetA = randomAngles[Math.floor(Math.random() * randomAngles.length)];

        const r = radiusCm * PIX_PER_CM;
        let startA = startAngRef.current;
        if (startA === null) {
            startA = Math.atan2(pencilPos.y - pinPos.y, pencilPos.x - pinPos.x);
            startAngRef.current = startA;
            drawDirectionRef.current = 1;
        }
        
        const totalSteps = Math.max(30, Math.floor(targetA / 3)); 
        let currentStep = 0;

        let pathPoints = `M ${(pinPos.x + Math.cos(startA) * r).toFixed(1)} ${(pinPos.y + Math.sin(startA) * r).toFixed(1)}`;
        setCurPath(pathPoints);

        const step = () => {
            currentStep++;
            const t = currentStep / totalSteps;
            const currentAng = startA! + drawDirectionRef.current * t * (targetA * Math.PI / 180);

            const cp = {
                x: pinPos.x + Math.cos(currentAng) * r,
                y: pinPos.y + Math.sin(currentAng) * r
            };
            setPencilPos(cp);
            pathPoints += ` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`;
            setCurPath(pathPoints);
            setSweepTotal(t * targetA);

            if (currentStep < totalSteps) {
                requestAnimationFrame(step);
            } else {
                setPaths([pathPoints]);
                setCurPath('');
                setSweepTotal(targetA);
                setActualAngle(targetA);
                setSectorCenter({...pinPos});
                setPhase('measure_angle');
                setIsAutoAnimating(false);
            }
        };

        requestAnimationFrame(step);
    };

    const pinToRuler = checkPointOnRuler(pinPos, 20, 0);
    const showConfirm = phase==='measure' && snapR(spreadPx)>=0.5 && pencilOnRuler(pencilPos) && pinToRuler;

    /* steps */
    const stepsInfo = [
        {id:1, label:'Drag ruler & compass to measure your radius'},
        {id:2, label:'Confirm Radius then drag pencil to draw a sector of any size'},
        {id:3, label:'Drag the 360° Protractor to center, align 0° and measure the sector angle'},
        {id:4, label:'Enter your measurements in the calculations panel to verify'},
    ];
    const stepActive = phase==='measure'? (showConfirm?2:1) : phase==='draw'?2 : phase==='measure_angle'?3 : 4;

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
                                <p className="m-0 mb-1 font-bold text-emerald-600 text-sm">✓ Lab Complete!</p>
                                <p className="m-0 text-xs text-emerald-700">r = {radiusCm} cm<br/>θ = {actualAngle}°<br/>Area = {((actualAngle/360)*Math.PI*(radiusCm**2)).toFixed(2)} cm²</p>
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
                        {markedPoints.map((pt,i) => (
                            <g key={i}>
                                <circle cx={pt.x} cy={pt.y} r={5} fill="#ef4444" stroke="#fff" strokeWidth={1.5}/>
                                <text x={pt.x+8} y={pt.y-6} fontSize={12} fontWeight={700} fill="#ef4444">{pt.label}</text>
                            </g>
                        ))}
                        {/* Completed sector fill and radii */}
                        {(phase === 'measure_angle' || phase === 'done') && startAngRef.current !== null && sectorCenter && (() => {
                            const r = radiusCm * PIX_PER_CM;
                            const endAng = startAngRef.current + drawDirectionRef.current * (actualAngle * Math.PI / 180);
                            const largeArcFlag = actualAngle > 180 ? 1 : 0;
                            const sweepFlag = drawDirectionRef.current > 0 ? 1 : 0;
                            const ex = sectorCenter.x + Math.cos(endAng) * r;
                            const ey = sectorCenter.y + Math.sin(endAng) * r;
                            const sx = sectorCenter.x + Math.cos(startAngRef.current) * r;
                            const sy = sectorCenter.y + Math.sin(startAngRef.current) * r;
                            return (
                                <path 
                                    d={`M ${sectorCenter.x} ${sectorCenter.y} L ${sx} ${sy} A ${r} ${r} 0 ${largeArcFlag} ${sweepFlag} ${ex} ${ey} Z`}
                                    fill="rgba(14, 165, 233, 0.18)"
                                    stroke="#0288d1"
                                    strokeWidth="2.5"
                                />
                            );
                        })()}
                        {/* Ongoing drawing paths */}
                        {paths.map((p,i)=><path key={i} d={p} fill="none" stroke="#0288d1" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>)}
                        {curPath && <path d={curPath} fill="none" stroke="#0288d1" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>}
                        {/* Starting radius line while drawing */}
                        {phase === 'draw' && startAngRef.current !== null && (
                            <line x1={pinPos.x} y1={pinPos.y} x2={pinPos.x + Math.cos(startAngRef.current)*radiusCm*PIX_PER_CM} y2={pinPos.y + Math.sin(startAngRef.current)*radiusCm*PIX_PER_CM} stroke="#0288d1" strokeWidth={2.5} />
                        )}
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

                    {/* Protractor - Always visible */}
                    <div
                        data-who="protractor"
                        style={{
                            position: 'absolute',
                            left: protractorPos.x - PROTRACTOR_BOX.cx, // centre dot at protractorPos
                            top: protractorPos.y - PROTRACTOR_BOX.cy,
                            cursor: 'grab',
                            zIndex: 12,
                            pointerEvents: 'none', // only the protractor's own shape takes the pointer
                            transform: `rotate(${protractorAngle}deg)`,
                            transformOrigin: `${PROTRACTOR_BOX.cx}px ${PROTRACTOR_BOX.cy}px`
                        }}
                    >
                        <ProtractorSVG />
                    </div>

                    {/* Compass (Grade 8 drawing); the workspace handlers pick its parts */}
                    <CompassView
                        pin={pinPos}
                        pencil={pencilPos}
                        flipped={compassFlipped}
                        label={compassLabel ? `r = ${(spreadPx / PIX_PER_CM).toFixed(1)} cm` : null}
                        snap={snapRing}
                    />

                    {/* Auto draw (this lab's helper): draws a sector of a random angle */}
                    {phase === 'draw' && (
                        <div style={{position:'absolute',bottom:20,left:'50%',transform:'translateX(-50%)',zIndex:30}}>
                            {isAutoAnimating ? (
                                <div style={{padding:'8px 20px',background:'#1e293b',color:'#f8fafc',fontSize:12,fontWeight:700}}>Drawing sector...</div>
                            ) : (
                                <button onClick={startAutoDraw} title="Draw a sector automatically"
                                    style={{padding:'8px 20px',background:'#fff',color:'#c2410c',border:'1px solid #f97316',borderRadius:'0.5rem',fontWeight:700,fontSize:12,cursor:'pointer'}}>
                                    ⚡ Auto Draw Sector
                                </button>
                            )}
                        </div>
                    )}

                    {/* Snap hint when protractor is near pin */}
                    {phase === 'measure_angle' && sectorCenter && dist(protractorPos, sectorCenter) < 40 && dist(protractorPos, sectorCenter) > 1.5 && (
                        <div style={{position:'absolute',left:protractorPos.x+12,top:protractorPos.y-34,background:'#f0fdf4',border:'1.5px solid #22c55e',borderRadius:0,padding:'2px 8px',fontSize:11,fontWeight:700,color:'#16a34a',zIndex:25,pointerEvents:'none'}}>
                            🧲 Snaps to Center Pin!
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
                                startAngRef.current = null;
                            }}
                                style={{padding:'10px 28px',background:'#0ea5e9',color:'#fff',border:'none',borderRadius:0,fontWeight:700,fontSize:14,cursor:'pointer',boxShadow:'0 4px 14px rgba(14,165,233,.4)'}}>
                                Confirm Radius ({snapR(spreadPx).toFixed(1)} cm) →
                            </button>
                        </div>
                    )}

                    {/* Draw hint */}
                    {phase==='draw' && (
                        <div style={{position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',background:'rgba(255,255,255,.9)',backdropFilter:'blur(4px)',border:'1.5px solid #e2e8f0',borderRadius:0,padding:'6px 16px',fontSize:12,fontWeight:600,color:'#475569',zIndex:25,pointerEvents:'none',whiteSpace:'nowrap'}}>
                            ✏️ Drag the pencil leg or the black head round the needle to draw a sector. Let go to finish.
                        </div>
                    )}

                    {/* Measure angle hint */}
                    {phase==='measure_angle' && (
                        <div style={{position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',background:'rgba(255,255,255,.9)',backdropFilter:'blur(4px)',border:'1.5px solid #22c55e',borderRadius:0,padding:'6px 16px',fontSize:12,fontWeight:600,color:'#15803d',zIndex:25,pointerEvents:'none',whiteSpace:'nowrap', boxShadow: '0 4px 12px rgba(34,197,94,0.1)'}}>
                            📐 Drag the protractor's centre onto the centre pin &amp; align 0° to measure the angle!
                        </div>
                    )}

                    </div>
                </div>

                {/* RIGHT: CalcPanel */}
                <CalcPanel
                    radiusCm={radiusCm}
                    actualAngle={actualAngle}
                    phase={phase}
                    setPhase={setPhase}
                    markDone={markDone}
                />
            </div>

            <div className="mt-auto">{navBtn}</div>
        </div>
    );
}
