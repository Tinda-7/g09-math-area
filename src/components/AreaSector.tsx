import { useState, useRef, useCallback, useEffect, MouseEvent as RME } from 'react';
import { CommonProps } from '../types';
import CompassSVG from './visualizations/CompassSVG';
import RulerSVG from './visualizations/RulerSVG';
import ProtractorSVG from './visualizations/ProtractorSVG';

const PIX_PER_CM = 30;
const RULER_W = 520;
const RULER_H = 70;

/* ── helpers ── */
function dist(a: {x:number,y:number}, b: {x:number,y:number}) {
    return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2);
}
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
    const [compassAngle, setCompassAngle] = useState(0);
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
        setCompassAngle(0);
        setPhase('measure');
        setPaths([]);
        setCurPath('');
        setSweepTotal(0);
        setMarkedPoints([]);
        setProtractorPos({x:300, y:150});
        setProtractorAngle(0);
        startAngRef.current = null;
        drawDirectionRef.current = 1;
        drawingRef.current = false;
        lastAngRef.current = null;
    };

    // Protractor states
    const [protractorPos, setProtractorPos] = useState({ x: 300, y: 150 });
    const [protractorAngle, setProtractorAngle] = useState(0);

    const dragRef = useRef<{who:'ruler'|'pin'|'pencil'|'protractor'|null, ox:number, oy:number}>({who:null,ox:0,oy:0});
    const rotateDrag = useRef({ active: false, angleOffset: 0 });
    const protractorRotateDrag = useRef({ active: false, angleOffset: 0 });
    const compassRotateDrag = useRef({ active: false, angleOffset: 0 });

    const lastAngRef = useRef<number|null>(null);
    const startAngRef = useRef<number|null>(null);
    const drawDirectionRef = useRef<number>(1);
    const drawingRef = useRef(false);

    // Ruler rotation
    const handleRotateMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        const r = wsRef.current!.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - rulerPos.y,
            e.clientX - r.left - rulerPos.x
        ) * (180 / Math.PI);
        rotateDrag.current = { active: true, angleOffset: rulerAngle - mouseAngle };
    };

    const handleRotateMouseMove = useCallback((e: globalThis.MouseEvent) => {
        if (!rotateDrag.current.active) return;
        const r = wsRef.current!.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - rulerPos.y,
            e.clientX - r.left - rulerPos.x
        ) * (180 / Math.PI);
        setRulerAngle(mouseAngle + rotateDrag.current.angleOffset);
    }, [rulerPos.x, rulerPos.y, rulerAngle]);

    const handleRotateMouseUp = useCallback(() => {
        rotateDrag.current.active = false;
    }, []);

    // Protractor rotation
    const handleProtractorRotateMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        const r = wsRef.current!.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - protractorPos.y,
            e.clientX - r.left - protractorPos.x
        ) * (180 / Math.PI);
        protractorRotateDrag.current = { active: true, angleOffset: protractorAngle - mouseAngle };
    };

    const handleProtractorRotateMouseMove = useCallback((e: globalThis.MouseEvent) => {
        if (!protractorRotateDrag.current.active) return;
        const r = wsRef.current!.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - protractorPos.y,
            e.clientX - r.left - protractorPos.x
        ) * (180 / Math.PI);
        setProtractorAngle(mouseAngle + protractorRotateDrag.current.angleOffset);
    }, [protractorPos.x, protractorPos.y, protractorAngle]);

    const handleProtractorRotateMouseUp = useCallback(() => {
        protractorRotateDrag.current.active = false;
        if (compassRotateDrag.current.active) {
            compassRotateDrag.current.active = false;
            setCurPath(p => {
                if(p) setPaths(prev => [...prev, p]);
                return '';
            });
        }
    }, [setPaths]);

    // Compass rotation
    const handleCompassRotateMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        const r = wsRef.current!.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - pinPos.y,
            e.clientX - r.left - pinPos.x
        ) * (180 / Math.PI);
        compassRotateDrag.current = { active: true, angleOffset: compassAngle - mouseAngle };
        setCurPath(`M ${pencilPos.x.toFixed(1)} ${pencilPos.y.toFixed(1)}`);
    };

    const handleCompassRotateMouseMove = useCallback((e: globalThis.MouseEvent) => {
        if (!compassRotateDrag.current.active) return;
        const r = wsRef.current!.getBoundingClientRect();
        const mouseAngle = Math.atan2(
            e.clientY - r.top - pinPos.y,
            e.clientX - r.left - pinPos.x
        ) * (180 / Math.PI);
        const newAngle = mouseAngle + compassRotateDrag.current.angleOffset;
        setCompassAngle(newAngle);

        // Also update pencilPos based on new compass angle
        const radiusPx = dist(pinPos, pencilPos);
        const rad = (newAngle * Math.PI) / 180;
        const cp = {
            x: pinPos.x + radiusPx * Math.cos(rad),
            y: pinPos.y + radiusPx * Math.sin(rad)
        };
        setPencilPos(cp);
        setCurPath(p => p + ` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
    }, [pinPos, pencilPos, compassAngle]);

    useEffect(() => {
        window.addEventListener('mousemove', handleRotateMouseMove);
        window.addEventListener('mouseup', handleRotateMouseUp);
        window.addEventListener('mousemove', handleProtractorRotateMouseMove);
        window.addEventListener('mouseup', handleProtractorRotateMouseUp);
        window.addEventListener('mousemove', handleCompassRotateMouseMove);
        return () => {
            window.removeEventListener('mousemove', handleRotateMouseMove);
            window.removeEventListener('mouseup', handleRotateMouseUp);
            window.removeEventListener('mousemove', handleProtractorRotateMouseMove);
            window.removeEventListener('mouseup', handleProtractorRotateMouseUp);
            window.removeEventListener('mousemove', handleCompassRotateMouseMove);
        };
    }, [handleRotateMouseMove, handleRotateMouseUp, handleProtractorRotateMouseMove, handleProtractorRotateMouseUp, handleCompassRotateMouseMove]);

    const toWS = (e:{clientX:number,clientY:number}) => {
        const r = wsRef.current!.getBoundingClientRect();
        return {x: e.clientX-r.left, y: e.clientY-r.top};
    };

    const spreadPx = dist(pinPos, pencilPos);
    const spreadPxDisplay = radiusCm>0 ? radiusCm*PIX_PER_CM : spreadPx;
    const radiusDisplay = phase==='measure'? snapR(spreadPx) : radiusCm;

    const checkPointOnRuler = (pp: {x:number, y:number}, yTol: number, minX: number) => {
        const originX = rulerPos.x;
        const originY = rulerPos.y + RULER_H/2;
        const angleRad = (rulerAngle * Math.PI) / 180;
        
        const dx = pp.x - originX;
        const dy = pp.y - originY;
        
        // Inverse rotation: un-rotate pp into ruler-local space
        const localX = dx * Math.cos(-angleRad) - dy * Math.sin(-angleRad);
        const localY = dx * Math.sin(-angleRad) + dy * Math.cos(-angleRad);
        
        return Math.abs(localY) <= yTol && localX >= minX && localX <= RULER_W;
    };
    const pencilOnRuler = (pp:{x:number,y:number}) => checkPointOnRuler(pp, RULER_H/2 + 20, 10);

    /* snap pin to ruler's 0cm mark (0cm is at offset 15px, transform-origin '0 50%') */
    const get0cmWorldPos = () => {
        const angleRad = (rulerAngle * Math.PI) / 180;
        return {
            x: rulerPos.x + 15 * Math.cos(angleRad),
            y: rulerPos.y + RULER_H/2 + 15 * Math.sin(angleRad)
        };
    };

    const onDown = useCallback((e: RME<HTMLDivElement>) => {
        if(isAutoAnimating) return;
        const pos = toWS(e);
        const t = (e.target as HTMLElement);
        const who = t.closest('[data-who]')?.getAttribute('data-who') as typeof dragRef.current.who;
        if(!who) return;
        e.preventDefault();

        if(who==='pencil' && phase==='draw') {
            drawingRef.current = true;
            const ang = Math.atan2(pos.y-pinPos.y, pos.x-pinPos.x);
            lastAngRef.current = ang;
            if (startAngRef.current === null) {
                startAngRef.current = ang;
                drawDirectionRef.current = 1;
            }
            const r = radiusCm*PIX_PER_CM;
            const cp = {x: pinPos.x+Math.cos(ang)*r, y: pinPos.y+Math.sin(ang)*r};
            setPencilPos(cp);
            
            setCurPath(`M ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
            dragRef.current = {who:'pencil', ox:0, oy:0};
            return;
        }

        dragRef.current = {who, ox: pos.x-(who==='ruler'?rulerPos.x:who==='pin'?pinPos.x:who==='protractor'?protractorPos.x:pencilPos.x),
                                oy: pos.y-(who==='ruler'?rulerPos.y:who==='pin'?pinPos.y:who==='protractor'?protractorPos.y:pencilPos.y)};
    }, [phase, pinPos, pencilPos, rulerPos, protractorPos, radiusCm, isAutoAnimating]);

    const onMove = useCallback((e: RME<HTMLDivElement>) => {
        if(isAutoAnimating) return;
        const {who,ox,oy} = dragRef.current;
        if(!who) return;
        e.preventDefault();
        const pos = toWS(e);
        const wsRect = wsRef.current!.getBoundingClientRect();
        const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(val, max));

        if(who==='ruler') { 
            let nx = pos.x - ox;
            let ny = pos.y - oy;
            nx = clamp(nx, 0, wsRect.width - RULER_W);
            ny = clamp(ny, 0, wsRect.height - RULER_H);
            setRulerPos({x:nx, y:ny}); 
            return; 
        }

        if(who==='protractor') {
            let nx = pos.x-ox;
            let ny = pos.y-oy;
            nx = clamp(nx, 170, wsRect.width - 170);
            ny = clamp(ny, 173, wsRect.height - 12);
            // Snap to sector vertex (sectorCenter || pinPos) if very close
            const centerPoint = sectorCenter || pinPos;
            if (dist({x: nx, y: ny}, centerPoint) < 15) {
                nx = centerPoint.x;
                ny = centerPoint.y;
            }
            setProtractorPos({x:nx, y:ny});
            return;
        }

        if(who==='pin') {
            let np = {x:pos.x-ox, y:pos.y-oy};
            np.x = clamp(np.x, 20, wsRect.width - 20);
            np.y = clamp(np.y, 250, wsRect.height - 20);
            // Snap pin to ruler's 0cm mark when dragged within 20px
            const zeroMark = get0cmWorldPos();
            if(dist(np, zeroMark) < 20) np = { x: zeroMark.x, y: zeroMark.y };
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
                let curA = Math.atan2(dy,dx);
                if(lastAngRef.current!==null){
                    let diff = curA - lastAngRef.current;
                    if(diff>Math.PI) diff-=2*Math.PI;
                    if(diff<-Math.PI) diff+=2*Math.PI;
                    
                    if (sweepTotal === 0 && Math.abs(diff) > 0.01) {
                        drawDirectionRef.current = diff > 0 ? 1 : -1;
                    }
                    
                    const addedSweep = Math.abs(diff*180/Math.PI);
                    if(addedSweep > 0.1) {
                        let newSweep = sweepTotal + addedSweep;
                        // Limit free draw to 360 degrees
                        if (newSweep >= 360) {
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
                        } else {
                            setSweepTotal(newSweep);
                            lastAngRef.current = curA;
                            const cp = {x:pinPos.x+Math.cos(curA)*r, y:pinPos.y+Math.sin(curA)*r};
                            setPencilPos(cp);
                            setCurPath(p=>p+` L ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
                            setCompassAngle(curA * 180 / Math.PI);
                        }
                    }
                }
            } else if(phase==='measure') {
                const np = {x:pos.x-ox, y:pos.y-oy};
                np.x = clamp(np.x, 20, wsRect.width - 20);
                np.y = clamp(np.y, 250, wsRect.height - 20);
                /* if near ruler, snap Y to ruler surface */
                if(pencilOnRuler(np)){
                    np.y = rulerPos.y + RULER_H/2;
                    /* clamp X so it can't go left of pin on ruler */
                    np.x = Math.max(pinPos.x, np.x);
                }
                setPencilPos(np);
                setCompassAngle(Math.atan2(np.y - pinPos.y, np.x - pinPos.x) * 180 / Math.PI);
            } else {
                const np = {x:pos.x-ox, y:pos.y-oy};
                np.x = clamp(np.x, 20, wsRect.width - 20);
                np.y = clamp(np.y, 250, wsRect.height - 20);
                setPencilPos(np);
                setCompassAngle(Math.atan2(np.y - pinPos.y, np.x - pinPos.x) * 180 / Math.PI);
            }
            return;
        }
    }, [phase, pinPos, pencilPos, rulerPos, radiusCm, isAutoAnimating, sweepTotal, curPath, sectorCenter]);

    const onUp = useCallback(() => {
        const {who} = dragRef.current;
        if(who==='pencil' && phase==='draw' && drawingRef.current){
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
        dragRef.current={who:null,ox:0,oy:0};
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

    const pinToRuler = checkPointOnRuler(pinPos, RULER_H/2 + 20, 0);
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
                        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
                        onDoubleClick={(e) => {
                            if(isAutoAnimating) return;
                            const pos = toWS(e);
                            const label = String.fromCharCode(65 + markedPoints.length);
                            setMarkedPoints(prev => [...prev, {x: pos.x, y: pos.y, label}]);
                        }}
                        className="rounded-none relative overflow-hidden border border-slate-200 shadow-inner flex-1"
                        style={{
                            cursor:'default',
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
                    <div data-who="ruler" style={{position:'absolute',left:rulerPos.x,top:rulerPos.y,cursor:'grab',zIndex:10, transform: `rotate(${rulerAngle}deg)`, transformOrigin: '0 50%'}}>
                        <RulerSVG onRotateMouseDown={handleRotateMouseDown} width={RULER_W} height={RULER_H} />
                    </div>

                    {/* Protractor - Always visible */}
                    <div 
                        data-who="protractor" 
                        style={{
                            position: 'absolute',
                            left: protractorPos.x - 170, // center it (width is 340)
                            top: protractorPos.y - 173,  // baseline center at protractorPos (height 185, cy = height-12)
                            cursor: 'grab',
                            zIndex: 12,
                            transform: `rotate(${protractorAngle}deg)`,
                            transformOrigin: '50% calc(100% - 12px)'
                        }}
                    >
                        <ProtractorSVG onRotateMouseDown={handleProtractorRotateMouseDown} />
                    </div>

                    {/* Compass – positioned so pin tip aligns with pinPos */}
                    {(() => {
                        const legLength = 200;
                        const pxR = spreadPxDisplay;
                        const clamped = Math.min(pxR, legLength * 1.8);
                        const half = clamped / 2;
                        const h = Math.sqrt(Math.max(0, legLength * legLength - half * half));
                        const svgW = Math.max(300, clamped + 100);
                        const cX = svgW / 2;
                        const topY = 50;
                        const left = pinPos.x - (cX - half);
                        const top  = pinPos.y - (topY + h);
                        
                        return (
                            <div style={{position:'absolute', left, top, zIndex:15, pointerEvents:'none'}}>
                                <CompassSVG 
                                    radius={spreadPxDisplay / PIX_PER_CM} 
                                    pixelsPerCm={PIX_PER_CM}
                                    rotation={compassAngle}
                                    onRotateMouseDown={handleCompassRotateMouseDown}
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

                        const compA = (compassAngle * Math.PI) / 180;
                        const localX = half;
                        const localY = -90; 
                        
                        const topHandleX = pinPos.x + (localX * Math.cos(compA) - localY * Math.sin(compA));
                        const topHandleY = pinPos.y + (localX * Math.sin(compA) + localY * Math.cos(compA));

                        const adY = -35;
                        const autoDrawX = pinPos.x + (localX * Math.cos(compA) - adY * Math.sin(compA));
                        const autoDrawY = pinPos.y + (localX * Math.sin(compA) + adY * Math.cos(compA));

                        return (
                            <>
                                {/* Auto Draw Button */}
                                {phase === 'draw' && !isAutoAnimating && (
                                    <button
                                        onClick={startAutoDraw}
                                        style={{
                                            position: 'absolute',
                                            left: autoDrawX - 60,
                                            top: autoDrawY - 15,
                                            width: 120,
                                            height: 30,
                                            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                            color: '#fff',
                                            border: '2px solid #fff',
                                            borderRadius: 0,
                                            fontSize: 11,
                                            fontWeight: 'bold',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 4,
                                            boxShadow: '0 4px 10px rgba(217,119,6,0.3)',
                                            zIndex: 35,
                                            transition: 'all 0.2s',
                                        }}
                                        title="Click to draw a beautiful sector automatically"
                                    >
                                        ⚡ Auto Draw Sector
                                    </button>
                                )}

                                {/* Auto-animating status badge */}
                                {isAutoAnimating && (
                                    <div
                                        style={{
                                            position: 'absolute',
                                            left: autoDrawX - 60,
                                            top: autoDrawY - 15,
                                            width: 120,
                                            height: 30,
                                            background: '#1e293b',
                                            color: '#f8fafc',
                                            border: '2px solid #475569',
                                            borderRadius: 0,
                                            fontSize: 10,
                                            fontWeight: 'bold',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            zIndex: 35,
                                        }}
                                    >
                                        Drawing sector...
                                    </div>
                                )}

                                {/* Top Handle Drag Grip */}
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

                                {/* Pin Needle point indicator */}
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
                                        title="Compass Pin (Center of Sector)"
                                    />
                                )}

                                {/* Pencil lead tip target */}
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
                                        title={phase === 'draw' ? 'Drag directly here to draw sector' : 'Drag pencil to adjust radius'}
                                    />
                                )}
                            </>
                        );
                    })()}

                    {/* Radius reading label */}
                    {phase==='measure' && pencilOnRuler(pencilPos) && snapR(spreadPx)>0 && (
                        <div style={{position:'absolute',left:pencilPos.x+12,top:pencilPos.y-28,background:'#fff',border:'1.5px solid #0ea5e9',borderRadius:0,padding:'2px 8px',fontSize:12,fontWeight:700,color:'#0288d1',zIndex:25,pointerEvents:'none'}}>
                            r = {snapR(spreadPx).toFixed(1)} cm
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
                            ✏️ Drag the pencil to draw a sector of any angle! Release mouse to complete.
                        </div>
                    )}

                    {/* Measure angle hint */}
                    {phase==='measure_angle' && (
                        <div style={{position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',background:'rgba(255,255,255,.9)',backdropFilter:'blur(4px)',border:'1.5px solid #22c55e',borderRadius:0,padding:'6px 16px',fontSize:12,fontWeight:600,color:'#15803d',zIndex:25,pointerEvents:'none',whiteSpace:'nowrap', boxShadow: '0 4px 12px rgba(34,197,94,0.1)'}}>
                            📐 Drag the 360° Protractor center onto the Center Pin &amp; align 0° to measure the angle!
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
