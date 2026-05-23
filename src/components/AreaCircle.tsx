import { useState, useRef, useCallback, useEffect, MouseEvent as RME } from 'react';
import { CommonProps } from '../types';
import CompassSVG from './visualizations/CompassSVG';
import RulerSVG from './visualizations/RulerSVG';


const PIX_PER_CM = 30;
const RULER_W = 520;
const RULER_H = 70;

/* ── helpers ── */
function dist(a: {x:number,y:number}, b: {x:number,y:number}) {
    return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2);
}
function snapR(px:number){ return Math.round(px/PIX_PER_CM*10)/10; } // snap to 0.1 cm

/* ── CalcPanel ── */
function CalcPanel({ radius, area }: { radius:number; area:number }) {
    const [inp,setInp] = useState('');
    const [ok,setOk] = useState<boolean|null>(null);
    useEffect(()=>{ setInp(''); setOk(null); },[radius]);
    const verify = () => {
        const n = parseFloat(inp.replace(/[^0-9.]/g,''));
        setOk(Math.abs(n-area)<0.5);
    };
    const blue = '#0061a8';
    return (
        <div style={{width:230,flexShrink:0,borderRadius:0,overflow:'hidden',boxShadow:'0 4px 24px rgba(0,0,0,.13)',background:'#fff',display:'flex',flexDirection:'column'}}>
            <div style={{background:blue,padding:'12px 16px',color:'#fff',height:96,display:'flex',flexDirection:'column',justifyContent:'center'}}>
                <p style={{fontSize:10,fontWeight:700,letterSpacing:'1.5px',opacity:.85,margin:'0 0 4px'}}>FORMULA</p>
                <p style={{fontSize:16,fontWeight:800,margin:'0 0 4px'}}>Area = π × r²</p>
                <p style={{fontSize:11,opacity:.8,margin:0}}>π ≈ 3.142</p>
            </div>
            <div style={{padding:14,display:'flex',flexDirection:'column',gap:12}}>
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>RADIUS (R)</p>
                    <div style={{border:'1.5px solid #e2e8f0',borderRadius:0,padding:'7px 10px',display:'flex',justifyContent:'space-between'}}>
                        <span style={{fontWeight:700,color:'#1e293b'}}>{radius>0?radius.toFixed(1):'—'}</span>
                        <span style={{color:'#94a3b8',fontSize:12}}>cm</span>
                    </div>
                </div>
                <div>
                    <p style={{fontSize:9,fontWeight:700,letterSpacing:'1px',color:'#64748b',margin:'0 0 4px'}}>R²</p>
                    <div style={{border:'1.5px solid #e2e8f0',borderRadius:0,padding:'7px 10px',display:'flex',justifyContent:'space-between',background:'#f8fafc'}}>
                        <span style={{fontWeight:700,color:'#1e293b'}}>{radius>0?(radius**2).toFixed(2):'—'}</span>
                        <span style={{color:'#94a3b8',fontSize:12}}>cm²</span>
                    </div>
                </div>
                <div>
                    <p style={{fontSize:12,fontWeight:700,color:'#334155',margin:'0 0 5px'}}>Calculation (π × r²):</p>
                    <input value={inp} onChange={e=>{setInp(e.target.value);setOk(null);}}
                        placeholder={radius>0?`e.g. 3.14 × ${radius.toFixed(1)}²`:'Measure radius first'}
                        style={{width:'100%',boxSizing:'border-box',border:`1.5px solid ${ok===null?'#e2e8f0':ok?'#22c55e':'#ef4444'}`,borderRadius:0,padding:'7px 10px',fontSize:13,outline:'none'}}/>
                </div>
                <div>
                    <p style={{fontSize:12,fontWeight:700,color:'#334155',margin:'0 0 5px'}}>Total Area:</p>
                    <div style={{border:'1.5px solid #e2e8f0',borderRadius:0,padding:'9px 10px',background:'#f8fafc',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                        <span style={{fontSize:18,fontWeight:700,color:'#1e293b'}}>{radius>0?area.toFixed(2):'?'}</span>
                        {radius>0&&<span style={{fontSize:13,fontWeight:700,color:'#0288d1'}}>cm²</span>}
                    </div>
                </div>
                <button onClick={verify} disabled={!inp.trim()||radius===0}
                    style={{padding:'10px',borderRadius:0,border:'none',fontWeight:700,fontSize:13,cursor:inp.trim()&&radius>0?'pointer':'not-allowed',
                        background:!inp.trim()||radius===0?'#e2e8f0':ok===true?'#22c55e':ok===false?'#ef4444':'#29b6f6',
                        color:!inp.trim()||radius===0?'#94a3b8':'#fff',transition:'all .2s'}}>
                    {ok===true?'✓ Correct!':ok===false?'✗ Try Again':'Verify Results'}
                </button>
                {ok===true&&<p style={{fontSize:11,color:'#16a34a',textAlign:'center',margin:'-4px 0 0'}}>Well done! A = {area.toFixed(2)} cm²</p>}
                {ok===false&&<p style={{fontSize:11,color:'#dc2626',textAlign:'center',margin:'-4px 0 0'}}>Hint: 3.14 × {radius.toFixed(1)}² = {area.toFixed(2)}</p>}
            </div>
        </div>
    );
}

/* ── inline Ruler SVG ── */
function InlineRuler({width}:{width:number}){
    const ticks=[];
    const cmsTotal=Math.floor((width-40)/PIX_PER_CM);
    for(let i=0;i<=cmsTotal;i++){
        const x=20+i*PIX_PER_CM;
        ticks.push(<line key={`c${i}`} x1={x} y1={0} x2={x} y2={20} stroke="#555" strokeWidth={2}/>);
        ticks.push(<text key={`t${i}`} x={x} y={34} textAnchor="middle" fontSize={11} fill="#555" fontWeight="bold">{i}</text>);
        if(i<cmsTotal) for(let j=1;j<10;j++){
            const mx=x+j*(PIX_PER_CM/10);
            ticks.push(<line key={`m${i}-${j}`} x1={mx} y1={0} x2={mx} y2={j===5?12:6} stroke="#999" strokeWidth={1}/>);
        }
    }
    return(
        <svg width={width} height={RULER_H} style={{display:'block',filter:'drop-shadow(0 2px 4px rgba(0,0,0,.15))'}}>
            <rect width={width} height={RULER_H} rx={0} fill="#fef3c7" stroke="#d97706" strokeWidth={2}/>
            <rect width={width} height={5} rx={0} fill="#fbbf24"/>
            <g transform="translate(0,4)">{ticks}</g>
            <text x={width-40} y={RULER_H/2+5} fontSize={10} fill="#d97706" fontStyle="italic" opacity={.6}>cm</text>
        </svg>
    );
}



/* ── Main Component ── */
type Phase='measure'|'draw'|'done';

export default function AreaCircle({ markDone, navBtn }: CommonProps) {
    const wsRef = useRef<HTMLDivElement>(null);



    const [rulerPos,  setRulerPos]  = useState({x:60, y:710});
    const [rulerAngle, setRulerAngle] = useState(0);
    const [pinPos,    setPinPos]    = useState({x:200,y:350});
    const [pencilPos, setPencilPos] = useState({x:380,y:350});
    const [radiusCm,  setRadiusCm]  = useState(0);
    const [phase,     setPhase]     = useState<Phase>('measure');
    const [isAutoAnimating, setIsAutoAnimating] = useState(false);

    const [paths,       setPaths]       = useState<string[]>([]);
    const [curPath,     setCurPath]     = useState('');
    const [sweepTotal,  setSweepTotal]  = useState(0);
    const [markedPoints, setMarkedPoints] = useState<{x:number;y:number;label:string}[]>([]);
    const lastClickRef = useRef<{t:number;x:number;y:number}|null>(null);

    const handleReset = () => {
        setRulerPos({x:60, y:710});
        setRulerAngle(0);
        setPinPos({x:200,y:350});
        setPencilPos({x:380,y:350});
        setRadiusCm(0);
        setPhase('measure');
        setPaths([]);
        setCurPath('');
        setSweepTotal(0);
        setMarkedPoints([]);
        lastClickRef.current = null;
    };

    const dragRef = useRef<{who:'ruler'|'pin'|'pencil'|null, ox:number, oy:number}>({who:null,ox:0,oy:0});
    const rotateDrag = useRef({ active: false, angleOffset: 0 });
    const lastAngRef = useRef<number|null>(null);
    const drawingRef = useRef(false);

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

    useEffect(() => {
        window.addEventListener('mousemove', handleRotateMouseMove);
        window.addEventListener('mouseup', handleRotateMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleRotateMouseMove);
            window.removeEventListener('mouseup', handleRotateMouseUp);
        };
    }, [handleRotateMouseMove, handleRotateMouseUp]);

    const toWS = (e:{clientX:number,clientY:number}) => {
        const r = wsRef.current!.getBoundingClientRect();
        return {x: e.clientX-r.left, y: e.clientY-r.top};
    };

    /* compute spread in px from pin and pencil positions */
    const spreadPx = dist(pinPos, pencilPos);
    const radiusDisplay = phase==='measure'? snapR(spreadPx) : radiusCm;
    const area = Math.PI * radiusDisplay**2;

    /* is pencil close to ruler? */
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

    /* snap pin world-pos to ruler's 0cm mark (offset 15px) in world space */
    const get0cmWorldPos = () => {
        const angleRad = (rulerAngle * Math.PI) / 180;
        return {
            x: rulerPos.x + 15 * Math.cos(angleRad),
            y: rulerPos.y + RULER_H/2 + 15 * Math.sin(angleRad)
        };
    };

    /* pointer-events on the workspace div */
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
            const r = radiusCm*PIX_PER_CM;
            const cp = {x: pinPos.x+Math.cos(ang)*r, y: pinPos.y+Math.sin(ang)*r};
            setPencilPos(cp);
            setCurPath(`M ${cp.x.toFixed(1)} ${cp.y.toFixed(1)}`);
            dragRef.current = {who:'pencil', ox:0, oy:0};
            return;
        }

        dragRef.current = {who, ox: pos.x-(who==='ruler'?rulerPos.x:who==='pin'?pinPos.x:pencilPos.x),
                                oy: pos.y-(who==='ruler'?rulerPos.y:who==='pin'?pinPos.y:pencilPos.y)};
    }, [phase, pinPos, pencilPos, rulerPos, radiusCm, isAutoAnimating]);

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

        if(who==='pin') {
            let np = {x:pos.x-ox, y:pos.y-oy};
            np.x = clamp(np.x, 20, wsRect.width - 20);
            np.y = clamp(np.y, 250, wsRect.height - 20);
            // Snap pin to the ruler's 0cm mark when dragged close (within 20px)
            const zeroMark = get0cmWorldPos();
            const dToZero = dist(np, zeroMark);
            if(dToZero < 20) {
                np = { x: zeroMark.x, y: zeroMark.y };
            }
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
            }
            return;
        }
    }, [phase, pinPos, pencilPos, rulerPos, radiusCm, isAutoAnimating]);

    const onUp = useCallback(() => {
        const {who} = dragRef.current;
        if(who==='pencil' && phase==='draw' && drawingRef.current){
            drawingRef.current=false;
            if(curPath) { setPaths(p=>[...p,curPath]); setCurPath(''); }
            if(sweepTotal>=340){ setPhase('done'); markDone('circle-area'); }
        }
        dragRef.current={who:null,ox:0,oy:0};
    }, [phase, curPath, sweepTotal, markDone]);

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
                setPhase('done');
                setIsAutoAnimating(false);
                markDone('circle-area');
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

    useEffect(()=>{ if(phase==='done') markDone('circle-area'); },[phase,markDone]);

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
                                    <span style={{ color: stepActive===s.id?'#0061a8':'#475569', fontWeight: stepActive===s.id?600:400 }}>{s.label}</span>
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
                        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
                        onDoubleClick={(e) => {
                            if(isAutoAnimating) return;
                            const pos = toWS(e);
                            const label = String.fromCharCode(65 + markedPoints.length); // A, B, C...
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
                    <div data-who="ruler" style={{position:'absolute',left:rulerPos.x,top:rulerPos.y,cursor:'grab',zIndex:10, transform: `rotate(${rulerAngle}deg)`, transformOrigin: '0 50%'}}>
                        <RulerSVG onRotateMouseDown={handleRotateMouseDown} width={RULER_W} height={RULER_H} />
                    </div>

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
                        const topY = 40;
                        // Pin tip in SVG space: (cX - half, topY + h)
                        // We want that point at pinPos on screen
                        const left = pinPos.x - (cX - half);
                        const top  = pinPos.y - (topY + h);
                        const rotationAngle = (Math.atan2(pencilPos.y - pinPos.y, pencilPos.x - pinPos.x) * 180) / Math.PI;
                        return (
                            <div style={{position:'absolute', left, top, zIndex:15, pointerEvents:'none'}}>
                                <CompassSVG 
                                    radius={spreadPxDisplay / PIX_PER_CM} 
                                    pixelsPerCm={PIX_PER_CM}
                                    rotation={rotationAngle}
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
                        const topHandleX = pinPos.x + half * Math.cos(rotRad) + (h + 30) * Math.sin(rotRad);
                        const topHandleY = pinPos.y + half * Math.sin(rotRad) - (h + 30) * Math.cos(rotRad);

                        const autoDrawX = pinPos.x + half * Math.cos(rotRad) + (h + 75) * Math.sin(rotRad);
                        const autoDrawY = pinPos.y + half * Math.sin(rotRad) - (h + 75) * Math.cos(rotRad);

                        return (
                            <>
                                {/* Auto Draw 360° Button (attached just above the top handle) */}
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
                                        title="Click to draw the entire circle automatically"
                                    >
                                        ⚡ Auto Draw 360°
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
                                        Drawing circle...
                                    </div>
                                )}

                                {/* Top Handle Drag Grip (moves compass) */}
                                {!isAutoAnimating && (
                                    <div
                                        data-who="pin"
                                        style={{
                                            position: 'absolute',
                                            left: topHandleX - 40,
                                            top: topHandleY - 12,
                                            width: 80,
                                            height: 24,
                                            borderRadius: 0,
                                            background: 'rgba(30, 41, 59, 0.95)',
                                            border: '1.5px solid #64748b',
                                            color: '#cbd5e1',
                                            fontSize: 9,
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
                                style={{padding:'10px 28px',background:'#3b82f6',color:'#fff',border:'none',borderRadius:0,fontWeight:700,fontSize:14,cursor:'pointer',boxShadow:'0 4px 14px rgba(59,130,246,.4)'}}>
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
                <CalcPanel radius={radiusDisplay} area={area}/>
            </div>
            <div className="mt-auto">{navBtn}</div>
        </div>
    );
}
