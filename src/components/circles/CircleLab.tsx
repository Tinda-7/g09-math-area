import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SliderRow } from '../lab/LabKit';
import RulerInstrument from '../instruments/RulerInstrument';
import { PX_PER_CM, type Pt } from '../instruments/geometry';
import CalculatorLauncher from '../calculator/CalculatorLauncher';
import { evaluate, hasOperator, numbersIn } from '../calculator/mathEval';
import { MEASURE_TOL, valueOk } from '../solids/solidSpecs';
import { Field, MiniField, nameOf, symbolOf } from '../solids/SolidLab';

const label: CSSProperties = { fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em' };
const btn: CSSProperties = { border: 0, borderRadius: 8, padding: '7px 14px', color: 'white', background: '#f97316', fontWeight: 700, cursor: 'pointer' };

type Mode = 'sector' | 'segment';
const RADIUS = { min: 3, max: 6, step: 0.5, value: 5 };
const ANGLE = { min: 40, max: 160, step: 2, value: 74 };
const STROKE = '#1e3a8a';
const MARK = '#dc2626';

/**
 * Circle, centre O, radii OP and OR, chord PR and the minor arc PQR, drawn at true size
 * (as in the textbook figure: O above, chord PR below it, Q at the bottom of the arc).
 * Sector mode shades sector OPQR. Segment mode shades triangle OPR and hatches segment PQR;
 * the segment can be dragged out of the sector.
 */
function CircleDrawing({ mode, r, theta, offset, onOffset }: {
    mode: Mode; r: number; theta: number; offset: Pt; onOffset: (p: Pt) => void;
}) {
    const R = r * PX_PER_CM;
    const half = (theta * Math.PI) / 360;
    const P: [number, number] = [-R * Math.sin(half), R * Math.cos(half)];
    const Rp: [number, number] = [R * Math.sin(half), R * Math.cos(half)];
    const Q: [number, number] = [0, R];
    const M: [number, number] = [0, R * Math.cos(half)];
    const pad = 36, extra = mode === 'segment' ? Math.max(110, R * 0.9) : 0;
    const box = { x: -R - pad - extra, y: -R - pad, w: 2 * (R + pad + extra), h: 2 * (R + pad) + extra };
    const arc = `A ${R} ${R} 0 0 0 ${Rp[0]} ${Rp[1]}`;
    const sectorPath = `M 0 0 L ${P[0]} ${P[1]} ${arc} Z`;
    const segPath = `M ${P[0]} ${P[1]} ${arc} Z`;
    const ar = Math.min(26, R * 0.3);
    const angArc = `M ${-ar * Math.sin(half)} ${ar * Math.cos(half)} A ${ar} ${ar} 0 0 0 ${ar * Math.sin(half)} ${ar * Math.cos(half)}`;
    const sq = Math.min(10, R * Math.cos(half) * 0.2);
    const moved = Math.hypot(offset.x, offset.y) > 4;

    const drag = useRef<{ x: number; y: number; o: Pt } | null>(null);
    const [dragging, setDragging] = useState(false);
    const down = (e: React.PointerEvent<SVGGElement>) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.stopPropagation();
        drag.current = { x: e.clientX, y: e.clientY, o: offset };
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
    };
    const move = (e: React.PointerEvent<SVGGElement>) => {
        const d = drag.current;
        if (!d) return;
        // Keep the segment inside the drawing area.
        const sx = Math.min(Math.max(d.o.x + e.clientX - d.x, box.x - P[0] + 4), box.x + box.w - Rp[0] - 4);
        const sy = Math.min(Math.max(d.o.y + e.clientY - d.y, box.y - P[1] + 4), box.y + box.h - R - 4);
        onOffset({ x: sx, y: sy });
    };
    const up = () => { drag.current = null; setDragging(false); };
    const txt = (x: number, y: number, s: string, extraProps: Record<string, unknown> = {}) => (
        <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={16} fontWeight={700} fill="#0f172a" stroke="white" strokeWidth={3} paintOrder="stroke" style={{ pointerEvents: 'none' }} {...extraProps}>{s}</text>
    );
    const out = (p: [number, number], k: number) => { const L = Math.hypot(p[0], p[1]) || 1; return [p[0] + (p[0] / L) * k, p[1] + (p[1] / L) * k] as const; };
    const pl = out(P, 16), rl = out(Rp, 16), ql = out(Q, 16);

    return (
        <svg width={box.w} height={box.h} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} style={{ display: 'block', margin: '0 auto', userSelect: 'none' }} role="img"
            aria-label={mode === 'sector' ? 'Circle with sector OPQR shaded' : 'Circle with triangle OPR and segment PQR'}>
            <defs>
                <pattern id="seg-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="8" height="8" fill="#bfdbfe" /><line x1="0" y1="0" x2="0" y2="8" stroke="#1e40af" strokeWidth="1.6" />
                </pattern>
            </defs>
            <circle r={R} fill="white" stroke={STROKE} strokeWidth={2.4} />
            {mode === 'sector' && <path d={sectorPath} fill="#fdba74" fillOpacity={0.7} stroke={STROKE} strokeWidth={2.4} strokeLinejoin="round" />}
            {mode === 'segment' && <>
                <polygon points={`0,0 ${P.join(',')} ${Rp.join(',')}`} fill="#fdba74" fillOpacity={0.7} stroke={STROKE} strokeWidth={2.4} strokeLinejoin="round" />
                {/* where the segment was, once it has been pulled out */}
                {moved && <path d={segPath} fill="none" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5 4" />}
                <line x1={P[0]} y1={P[1]} x2={Rp[0]} y2={Rp[1]} stroke={MARK} strokeWidth={2.6} />
                <line x1={0} y1={0} x2={M[0]} y2={M[1]} stroke={MARK} strokeWidth={1.8} strokeDasharray="5 4" />
                <path d={`M ${sq} ${M[1]} L ${sq} ${M[1] - sq} L 0 ${M[1] - sq}`} fill="none" stroke={MARK} strokeWidth={1.5} />
                {txt(-9, M[1] * 0.55, 'h', { textAnchor: 'end', fill: MARK, fontStyle: 'italic', fontWeight: 800 })}
            </>}
            {mode === 'sector' && <line x1={0} y1={0} x2={P[0]} y2={P[1]} stroke={MARK} strokeWidth={2.6} />}
            {txt(P[0] / 2 - 10, P[1] / 2 - 4, 'r', { fill: MARK, fontStyle: 'italic', fontWeight: 800 })}
            <path d={angArc} fill="none" stroke="#0f172a" strokeWidth={1.4} />
            {txt(mode === 'segment' ? 22 : 0, ar + 12, `${theta}°`, { fontSize: 13, textAnchor: mode === 'segment' ? 'start' : 'middle' })}
            <circle r={3.5} fill="#0f172a" />
            {txt(0, -14, 'O')}
            {txt(pl[0], pl[1], 'P')}{txt(rl[0], rl[1], 'R')}
            {mode === 'sector' && txt(ql[0], ql[1], 'Q')}
            {mode === 'segment' && (
                <g transform={`translate(${offset.x} ${offset.y})`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                    style={{ cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none' }}>
                    <path d={segPath} fill="url(#seg-hatch)" stroke={STROKE} strokeWidth={2.4} strokeLinejoin="round" />
                    {txt(ql[0], ql[1], 'Q')}
                    {moved && <>{txt(pl[0], pl[1], 'P')}{txt(rl[0], rl[1], 'R')}</>}
                </g>
            )}
        </svg>
    );
}

/** Activity 4: area of a sector, and of a segment as sector − triangle. */
export function useCircleLab(getContainer: () => HTMLDivElement | null, onDone: () => void) {
    const [mode, setMode] = useState<Mode>('sector');
    const [r, setR] = useState(RADIUS.value);
    const [theta, setTheta] = useState(ANGLE.value);
    const [offset, setOffset] = useState<Pt>({ x: 0, y: 0 });
    const [measured, setMeasured] = useState<Record<string, string>>({});
    const [expr, setExpr] = useState('');
    const [answer, setAnswer] = useState('');
    const [feedback, setFeedback] = useState('');
    const [touched, setTouched] = useState(false);
    const [rulerPos, setRulerPos] = useState<Pt>({ x: 24, y: 470 });
    const [rulerAngle, setRulerAngle] = useState(0);
    const rulerHome = (): Pt => { const h = getContainer()?.clientHeight ?? 540; return { x: 24, y: Math.max(120, h - 74) }; };
    useEffect(() => { setRulerPos(rulerHome()); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const clearWork = () => { setMeasured({}); setExpr(''); setAnswer(''); setFeedback(''); };
    const choose = (m: Mode) => { setMode(m); setOffset({ x: 0, y: 0 }); clearWork(); setTouched(false); };
    const reset = () => { setR(RADIUS.value); setTheta(ANGLE.value); setOffset({ x: 0, y: 0 }); clearWork(); setTouched(false); setRulerPos(rulerHome()); setRulerAngle(0); };

    const half = (theta * Math.PI) / 360;
    const measures = mode === 'sector'
        ? [{ key: 'r', label: 'Radius OP, r', actual: r }]
        : [
            { key: 'r', label: 'Radius OP, r', actual: r },
            { key: 'c', label: 'Chord PR, c', actual: 2 * r * Math.sin(half) },
            { key: 'h', label: 'Height from O to PR, h', actual: r * Math.cos(half) },
        ];
    const mOk = measures.map(m => (measured[m.key] ?? '').trim() !== '' && Math.abs(Number(measured[m.key]) - m.actual) <= MEASURE_TOL + 1e-9);
    const allMeasured = mOk.every(Boolean);
    const mv: Record<string, number> = Object.fromEntries(measures.map(m => [m.key, Number(measured[m.key])]));
    const sectorA = (theta / 360) * Math.PI * mv.r * mv.r;
    const target = mode === 'sector' ? sectorA : sectorA - 0.5 * mv.c * mv.h;

    const exprVal = (() => { if (!expr.trim()) return null; try { return evaluate(expr); } catch { return null; } })();
    const typed = numbersIn(expr);
    const has = (x: number) => typed.some(n => Math.abs(n - x) < 1e-9);
    const missing = measures.filter(m => !has(mv[m.key]));
    const noTheta = !has(theta);
    const valueRight = exprVal !== null && valueOk(String(exprVal), target);
    const allWork = allMeasured && valueRight && hasOperator(expr) && missing.length === 0 && !noTheta;
    const exprHint = !allMeasured || !expr.trim() || allWork ? ''
        : exprVal === null ? 'Check the expression: use numbers, + − × ÷, brackets and π (or 3.142).'
            : !hasOperator(expr) ? 'Write the full working, not just the answer.'
                : noTheta ? `Use the angle θ = ${theta}° in the working.`
                    : missing.length ? `Substitute your measurement${missing.length > 1 ? 's' : ''} for ${missing.map(m => symbolOf(m.label)).join(', ')} into the formula.`
                        : mode === 'sector' ? 'Not yet. Check the fraction θ/360 and πr².' : 'Not yet. A segment is the sector minus triangle OPR.';
    const solved = feedback.startsWith('Correct');
    const active = solved ? 3 : allWork ? 3 : allMeasured ? 2 : touched ? 1 : 0;
    const check = () => {
        if (valueOk(answer, target)) { setFeedback('Correct! Your area matches your measurements.'); onDone(); }
        else setFeedback('Not yet. Work out your expression on the calculator again, then re-enter the area.');
    };

    const picker = { items: [{ id: 'sector', name: 'Sector' }, { id: 'segment', name: 'Segment' }], current: mode, onSelect: (id: string) => choose(id as Mode) };
    const onSlide = (set: (v: number) => void) => (v: number) => { set(v); setOffset({ x: 0, y: 0 }); clearWork(); setTouched(true); };
    const sliders = (
        <>
            <SliderRow label="Circle size" min={RADIUS.min} max={RADIUS.max} step={RADIUS.step} value={r} onChange={onSlide(setR)} />
            <SliderRow label="Angle POR" min={ANGLE.min} max={ANGLE.max} step={ANGLE.step} value={theta} onChange={onSlide(setTheta)} />
        </>
    );

    const moved = Math.hypot(offset.x, offset.y) > 4;
    const canvas = (
        <>
            {mode === 'segment' && moved && <div style={{ textAlign: 'center', marginBottom: 4 }}><button type="button" onClick={() => setOffset({ x: 0, y: 0 })} style={{ border: '1px solid #cbd5e1', background: 'white', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontSize: 12 }}>Put segment back</button></div>}
            <CircleDrawing mode={mode} r={r} theta={theta} offset={offset} onOffset={setOffset} />
        </>
    );

    const ruler = <RulerInstrument pos={rulerPos} angle={rulerAngle} onPosChange={setRulerPos} onAngleChange={setRulerAngle} getContainer={getContainer} zIndex={55} />;

    const template = mode === 'sector' ? 'θ/360 × π × r × r' : 'θ/360 × π × r × r − ½ × c × h';
    const example = mode === 'sector' ? '74/360*3.142*10*10' : '74/360*3.142*10*10-0.5*12*8';
    const panel = (
        <>
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 10, padding: 14 }}>
                <div style={label}>Formula</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: '#9a3412', marginTop: 6 }}>{mode === 'sector' ? <>Sector = θ/360 × πr²</> : <>Segment = θ/360 × πr² − ½ch</>}</div>
                <p style={{ margin: '7px 0 0', color: '#7c2d12', fontSize: 13 }}>{mode === 'sector'
                    ? 'θ = angle POR at the centre, r = radius. Use π = 3.142.'
                    : 'Segment = sector OPQR − triangle OPR. Triangle base = chord PR (c), height = perpendicular h from O to PR.'}</p>
            </div>

            <div>
                <div style={{ ...label, marginBottom: 8 }}>1 · Measurements (cm)</div>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${measures.length}, minmax(0, 1fr))`, gap: 6 }}>
                    {measures.map((m, i) => (
                        <MiniField key={m.key} symbol={symbolOf(m.label)} title={m.label} value={measured[m.key] ?? ''} ok={mOk[i]}
                            onChange={v => { setMeasured({ ...measured, [m.key]: v }); setFeedback(''); setTouched(true); }} />
                    ))}
                </div>
                <small style={{ color: '#64748b', display: 'block', marginTop: 6, lineHeight: 1.4 }}>
                    {measures.map(m => <Fragment key={m.key}><span><i style={{ fontWeight: 700 }}>{symbolOf(m.label)}</i> = {nameOf(m.label)};</span> </Fragment>)}
                    <span><i style={{ fontWeight: 700 }}>θ</i> = {theta}°.</span> {!allMeasured && <>Each box turns green when your reading is within 2 mm.</>}
                </small>
            </div>

            <div style={{ opacity: allMeasured ? 1 : 0.55 }}>
                <div style={{ ...label, marginBottom: 6 }}>2 · Complete working</div>
                <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Substitute θ and your measurements into <b style={{ color: '#9a3412' }}>{template}</b></div>
                <input type="text" value={expr} disabled={!allMeasured} spellCheck={false} autoComplete="off" aria-label="Complete working as one expression"
                    placeholder=""
                    onChange={e => { setExpr(e.target.value); setFeedback(''); }}
                    style={{
                        width: '100%', boxSizing: 'border-box', padding: '9px 11px', borderRadius: 8, fontSize: 15, fontFamily: "'Consolas','Courier New',monospace",
                        border: `1px solid ${allWork ? '#22c55e' : '#cbd5e1'}`, background: allWork ? '#f0fdf4' : 'white', color: allWork ? '#166534' : '#0f172a', fontWeight: allWork ? 700 : 400,
                    }} />
                <div style={{ minHeight: 18, marginTop: 4, fontSize: 12.5 }}>
                    {allWork
                        ? <span style={{ color: '#16a34a', fontWeight: 700 }}>✓ Working is correct. Now work it out on the calculator.</span>
                        : exprHint && <span style={{ color: '#b45309' }}>{exprHint}</span>}
                </div>
            </div>

            <div>
                <div style={{ ...label, marginBottom: 8 }}>3 · Area (cm²)</div>
                <CalculatorLauncher />
                <Field text={mode === 'sector' ? 'Area of sector OPQR' : 'Area of segment PQR'} value={answer} ok={solved} disabled={!allWork} placeholder={allWork ? 'Enter the area' : 'Complete the working first'}
                    onChange={v => { setAnswer(v); setFeedback(''); }} />
                <button onClick={check} disabled={!allWork} style={{ ...btn, padding: '10px 16px', width: '100%', marginTop: 12, opacity: allWork ? 1 : 0.5, cursor: allWork ? 'pointer' : 'not-allowed' }}>Check answer</button>
                {feedback && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 8, background: solved ? '#dcfce7' : '#fff7ed', color: solved ? '#166534' : '#9a3412', fontWeight: 700 }}>{feedback}</div>}
            </div>
        </>
    );

    const procedure: ReactNode[] = mode === 'sector' ? [
        <>Choose <strong>Sector</strong> and set the circle size and angle POR with the sliders.</>,
        <>Measure the radius <strong>r</strong> (OP) with the <strong>ruler</strong> and record it.</>,
        <>Type the <strong>complete working</strong>: θ/360 × π × r × r.</>,
        <>Work it out with the <strong>calculator</strong>, enter the <strong>area</strong>, then check it.</>,
    ] : [
        <>Choose <strong>Segment</strong>, set the sliders, and <strong>drag the shaded segment</strong> out to see triangle OPR and segment PQR separately.</>,
        <>Measure <strong>r</strong>, chord <strong>PR</strong> and height <strong>h</strong> with the <strong>ruler</strong> and record them.</>,
        <>Type the <strong>complete working</strong>: sector − triangle = θ/360 × π × r × r − ½ × c × h.</>,
        <>Work it out with the <strong>calculator</strong>, enter the <strong>area</strong>, then check it.</>,
    ];

    return { picker, sliders, canvas, ruler, panel, active, solved, reset, procedure };
}
