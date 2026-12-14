import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CalcShell, SevenSeg, usePress } from './CalcParts';
import { cmd, ins, showToken, useCalcEngine, type KeyDef } from './calcEngine';

/*
 * Look-alike of the navy two-line school calculator (fx-82MS layout): pale-grey oval SHIFT /
 * ALPHA / MODE / ON keys, round REPLAY disc, dot-matrix input line over a seven-segment
 * answer line, pink DEL / AC, every key legend in place, name strip CASIO fx-82MS S-V.P.A.M. (royy's request).
 */

const ORANGE = '#e9a23b';
const PINK = '#ef6a87';
const BLUE = '#3b9bf0';
const INK = '#20241c';

const X = ({ sup }: { sup: ReactNode }) => (
    <span><span style={{ fontFamily: "'Times New Roman',serif", fontStyle: 'italic', fontSize: '1.2em' }}>x</span><sup style={{ fontSize: '.62em' }}>{sup}</sup></span>
);

type K = KeyDef & { style?: 'fn' | 'num' | 'red'; blue?: ReactNode };

const FN: (K | null)[][] = [
    [
        { main: <X sup="-1" />, act: ins('⁻¹'), shift: <span><i style={{ fontFamily: 'serif' }}>x</i>!</span>, sAct: ins('!'), aria: 'reciprocal' },
        { main: 'nCr', act: ins('C'), shift: 'nPr', sAct: ins('P') },
        null, null,
        { main: 'Pol(', act: ins('Pol('), shift: 'Rec(', sAct: ins('Rec('), alpha: ':', aAct: ins(':') },
        { main: <X sup="3" />, act: ins('³'), shift: <span><sup style={{ fontSize: '.7em' }}>3</sup>√‾</span>, sAct: ins('∛('), aria: 'cube' },
    ],
    [
        { main: <span style={{ fontSize: 12 }}>a<span style={{ fontSize: 9 }}>b/c</span></span>, act: cmd('abc'), shift: 'd/c', sAct: cmd('dc'), aria: 'fraction a b/c' },
        { main: '√‾', act: ins('√('), aria: 'square root' },
        { main: <X sup="2" />, act: ins('²'), aria: 'square' },
        { main: '∧', act: ins('^('), shift: <span><sup style={{ fontSize: '.7em' }}>x</sup>√‾</span>, sAct: ins('ˣ√'), aria: 'power' },
        { main: 'log', act: ins('log('), shift: <span>10<sup>x</sup></span>, sAct: ins('10^(') },
        { main: 'ln', act: ins('ln('), shift: <span>e<sup>x</sup></span>, sAct: ins('e^('), alpha: <i style={{ fontFamily: 'serif' }}>e</i>, aAct: ins('e'), aria: 'natural log' },
    ],
    [
        { main: '(−)', act: ins('−'), alpha: 'A', aAct: ins('⟨A⟩'), aria: 'negative' },
        { main: <span style={{ letterSpacing: 1 }}>°′″</span>, act: cmd('dms'), shift: '←', sAct: cmd('dmsBack'), alpha: 'B', aAct: ins('⟨B⟩'), aria: 'degrees minutes seconds' },
        { main: 'hyp', act: cmd('hyp'), alpha: 'C', aAct: ins('⟨C⟩'), aria: 'hyperbolic' },
        { main: 'sin', act: ins('sin('), shift: <span>sin<sup>-1</sup></span>, sAct: ins('sin⁻¹('), alpha: 'D', aAct: ins('⟨D⟩') },
        { main: 'cos', act: ins('cos('), shift: <span>cos<sup>-1</sup></span>, sAct: ins('cos⁻¹('), alpha: 'E', aAct: ins('⟨E⟩') },
        { main: 'tan', act: ins('tan('), shift: <span>tan<sup>-1</sup></span>, sAct: ins('tan⁻¹('), alpha: 'F', aAct: ins('⟨F⟩') },
    ],
    [
        { main: 'RCL', act: cmd('rcl'), shift: 'STO', sAct: cmd('sto'), aria: 'recall' },
        { main: 'ENG', act: cmd('eng'), shift: '←', sAct: cmd('engBack'), aria: 'engineering' },
        { main: '(', act: ins('('), aria: 'open bracket' },
        { main: ')', act: ins(')'), alpha: 'X', aAct: ins('⟨X⟩'), aria: 'close bracket' },
        { main: ',', act: ins(','), shift: ';', sAct: cmd('noop'), alpha: 'Y', aAct: ins('⟨Y⟩'), aria: 'comma' },
        { main: 'M+', act: cmd('mplus'), shift: 'M−', sAct: cmd('mminus'), alpha: 'M', aAct: ins('⟨M⟩'), blue: <span>DT <span style={{ fontSize: 6 }}>⌞</span>CL<span style={{ fontSize: 6 }}>⌟</span></span>, aria: 'memory plus' },
    ],
];

const NUM: K[][] = [
    [
        { main: '7', act: ins('7'), style: 'num' }, { main: '8', act: ins('8'), style: 'num' }, { main: '9', act: ins('9'), style: 'num' },
        { main: 'DEL', act: cmd('del'), shift: 'INS', sAct: cmd('ins'), style: 'red', aria: 'delete' },
        { main: 'AC', act: cmd('ac'), shift: 'OFF', sAct: cmd('off'), style: 'red', aria: 'all clear' },
    ],
    [
        { main: '4', act: ins('4'), style: 'num' }, { main: '5', act: ins('5'), style: 'num' }, { main: '6', act: ins('6'), style: 'num' },
        { main: '×', act: ins('×'), style: 'num', aria: 'times' }, { main: '÷', act: ins('÷'), style: 'num', aria: 'divide' },
    ],
    [
        { main: '1', act: ins('1'), shift: <span style={{ color: BLUE }}>⌜<span style={{ color: ORANGE }}>S-SUM</span>⌝</span>, sAct: cmd('noop'), style: 'num' },
        { main: '2', act: ins('2'), shift: <span style={{ color: BLUE }}>⌜<span style={{ color: ORANGE }}>S-VAR</span>⌝</span>, sAct: cmd('noop'), style: 'num' },
        { main: '3', act: ins('3'), style: 'num' },
        { main: '+', act: ins('+'), style: 'num', aria: 'plus' }, { main: '−', act: ins('−'), style: 'num', aria: 'minus' },
    ],
    [
        { main: '0', act: ins('0'), shift: 'Rnd', sAct: ins('Rnd('), style: 'num' },
        { main: '•', act: ins('.'), shift: 'Ran#', sAct: ins('Ran#'), style: 'num', aria: 'point' },
        { main: 'EXP', act: ins('ᴇ'), shift: 'π', sAct: ins('π'), style: 'num', aria: 'exponent' },
        { main: 'Ans', act: ins('Ans'), shift: 'DRG▸', sAct: cmd('drg'), style: 'num' },
        { main: '=', act: cmd('eq'), shift: '%', sAct: cmd('pct'), style: 'num', aria: 'equals' },
    ],
];

function Key({ k, onPress }: { k: K; onPress: () => void }) {
    const { down, handlers } = usePress();
    const big = k.style === 'num' || k.style === 'red';
    const face: CSSProperties = k.style === 'red'
        ? { background: 'linear-gradient(#d9677a,#b8445a 75%,#a33a4f)', color: '#fff', fontSize: 15 }
        : big
            ? { background: 'linear-gradient(#a6a8b3,#868995 70%,#7a7d89)', color: '#fff', fontSize: 18 }
            : { background: 'linear-gradient(#3f4259,#272a3d 70%,#202233)', color: '#fff', fontSize: 11 };
    return (
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: k.shift && k.alpha ? 'space-between' : 'center', alignItems: 'flex-end', height: 11, fontSize: big ? 8 : 7.5, fontWeight: 700, lineHeight: '10px', padding: '0 2px', whiteSpace: 'nowrap', gap: 2 }}>
                {k.shift && <span style={{ color: ORANGE }}>{k.shift}</span>}
                {k.alpha && <span style={{ color: PINK, marginLeft: k.shift ? 0 : 'auto' }}>{k.alpha}</span>}
            </div>
            <button type="button" aria-label={k.aria ?? (typeof k.main === 'string' ? k.main : 'key')} onClick={onPress} {...handlers}
                style={{
                    ...face, height: big ? 27 : 19, border: '1px solid #171827', borderRadius: big ? 7 : 5, padding: 0, cursor: 'pointer', fontWeight: 700,
                    fontFamily: "'Trebuchet MS',Arial,sans-serif", whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: down ? 'inset 0 2px 3px rgba(0,0,0,.55)' : '0 2px 0 #14151f, 0 3px 4px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.28)',
                    transform: down ? 'translateY(2px)' : 'none',
                }}>{k.main}</button>
            {k.blue !== undefined && <div style={{ height: 0, overflow: 'visible', textAlign: 'center', fontSize: 7, fontWeight: 800, color: BLUE, lineHeight: '9px', whiteSpace: 'nowrap' }}>{k.blue}</div>}
        </div>
    );
}

function OvalKey({ label, onPress, aria }: { label: ReactNode; onPress: () => void; aria: string }) {
    const { down, handlers } = usePress();
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
            <div style={{ height: 12, fontSize: 8, fontWeight: 800, whiteSpace: 'nowrap', lineHeight: '12px' }}>{label}</div>
            <button type="button" aria-label={aria} onClick={onPress} {...handlers}
                style={{
                    width: '100%', height: 18, borderRadius: 999, border: '1px solid #8d909c', padding: 0, cursor: 'pointer',
                    background: 'linear-gradient(#f1f2f4,#c9cbd1)',
                    boxShadow: down ? 'inset 0 2px 3px rgba(0,0,0,.35)' : '0 2px 0 #2a2c3e, 0 3px 4px rgba(0,0,0,.4), inset 0 1px 0 #fff', transform: down ? 'translateY(2px)' : 'none',
                }} />
        </div>
    );
}

function Replay({ onPress }: { onPress: (c: 'up' | 'down' | 'left' | 'right') => void }) {
    const zone = (c: 'up' | 'down' | 'left' | 'right', pos: CSSProperties, aria: string) => (
        <button key={c} type="button" aria-label={aria} onClick={() => onPress(c)}
            style={{ position: 'absolute', ...pos, width: 24, height: 24, border: 0, background: 'transparent', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ width: 3, height: 3, borderRadius: '50%', background: '#9fa2ab' }} />
        </button>
    );
    return (
        <div style={{ position: 'relative', width: 66, height: 66, borderRadius: '50%', background: 'radial-gradient(circle at 45% 35%,#f2f3f5,#cfd1d6 60%,#a9acb4)', boxShadow: '0 3px 0 #23253a, 0 5px 7px rgba(0,0,0,.45), inset 0 -2px 3px rgba(0,0,0,.15)' }}>
            {zone('up', { left: 21, top: 1 }, 'replay up (previous sum)')}
            {zone('down', { left: 21, bottom: 1 }, 'replay down')}
            {zone('left', { left: 1, top: 21 }, 'replay left')}
            {zone('right', { right: 1, top: 21 }, 'replay right')}
        </div>
    );
}

export default function CalcMS({ onClose }: { onClose: () => void }) {
    const c = useCalcEngine('MS', onClose);
    const caretRef = useRef<HTMLSpanElement>(null);
    useEffect(() => { caretRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [c.tokens, c.cursor]);
    const out = c.out;
    const ind = (on: boolean, t: string) => <span style={{ visibility: on ? 'visible' : 'hidden' }}>{t}</span>;

    // The answer line, in seven-segment digits (errors and set-up prompts use the dot-matrix line).
    let seg: string | null = null; let exp: number | null = null;
    if (out.kind === 'num') { seg = out.mant; exp = out.exp; }
    else if (out.kind === 'frac') seg = `${out.neg ? '-' : ''}${out.whole !== null ? `${out.whole}┘` : ''}${out.num}┘${out.den}`;
    else if (out.kind === 'text' && !out.text.includes('ERROR')) seg = /^[-\d.°]+$/.test(out.text) ? out.text : null;
    const textLine = out.kind === 'text' && seg === null ? out.text : null;
    const caret = c.insert ? { borderLeft: `2px solid ${INK}`, marginRight: -2 } : { borderBottom: `2px solid ${INK}` };

    return (
        <CalcShell width={286} label="CASIO fx-82MS scientific calculator" onClose={onClose}>
            <div style={{ position: 'relative', padding: '10px 18px 22px' }}>
                {/* the case: full width at the top, a little narrower from the keys down, as on the real calculator */}
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 0, filter: 'drop-shadow(0 16px 18px rgba(0,0,0,.45))' }}>
                    <defs>
                        <linearGradient id="msCase" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0" stopColor="#262839" /><stop offset=".06" stopColor="#434660" /><stop offset=".5" stopColor="#4b4e69" />
                            <stop offset=".94" stopColor="#434660" /><stop offset="1" stopColor="#262839" />
                        </linearGradient>
                    </defs>
                    <path d="M5 0 H95 Q100 0 100 3.5 V27 C100 38 95.2 42 95.2 52 V91 Q95.2 100 83 100 H17 Q4.8 100 4.8 91 V52 C4.8 42 0 38 0 27 V3.5 Q0 0 5 0 Z"
                        fill="url(#msCase)" stroke="#14151f" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    <path d="M2.2 4 V27 C2.2 36 6.5 41 7 50" fill="none" stroke="#1d1f2e" strokeWidth="5" opacity=".55" vectorEffect="non-scaling-stroke" />
                    <path d="M97.8 4 V27 C97.8 36 93.5 41 93 50" fill="none" stroke="#1d1f2e" strokeWidth="5" opacity=".55" vectorEffect="non-scaling-stroke" />
                </svg>
                <div style={{ position: 'relative', zIndex: 1 }}>
                {/* name strip */}
                <div style={{ position: 'relative', height: 58, margin: '0 2px' }}>
                    <span style={{ position: 'absolute', left: 4, top: 10, fontFamily: "'Arial Black','Arial Bold',Arial,sans-serif", fontWeight: 900, fontSize: 17, letterSpacing: '.06em', color: '#e4e6ee', transform: 'scaleX(1.18)', transformOrigin: 'left' }}>CASIO</span>
                    <span style={{ position: 'absolute', right: 4, top: 10, fontFamily: "'Times New Roman',Georgia,serif", fontStyle: 'italic', fontSize: 15, color: '#e4e6ee' }}>fx-82MS</span>
                    <span style={{ position: 'absolute', left: 0, right: 0, top: 37, textAlign: 'center', fontFamily: "'Arial Black',Arial,sans-serif", fontWeight: 900, fontSize: 12.5, letterSpacing: '.14em', color: '#d4465f' }}>S-V.P.A.M.</span>
                </div>

                {/* LCD */}
                <div style={{ margin: '0 4px 12px', padding: '6px 8px', background: 'linear-gradient(#3a3d55,#2b2d42)', borderRadius: 6, boxShadow: 'inset 0 1px 2px rgba(0,0,0,.7), 0 1px 0 rgba(255,255,255,.12)' }}>
                    <div style={{ height: 70, background: 'linear-gradient(#f2f3ee,#e1e3dc)', borderRadius: 2, padding: '1px 6px 3px', boxSizing: 'border-box', color: INK, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: 'inset 0 2px 5px rgba(0,0,0,.3)' }}>
                        {!c.off && (
                            <>
                                <div style={{ display: 'flex', gap: 4, fontSize: 7, height: 9, lineHeight: '9px', fontWeight: 800, fontFamily: 'Arial,sans-serif' }}>
                                    {ind(c.shift, 'S')}{ind(c.alpha, 'A')}{ind(c.vars.M !== 0, 'M')}{ind(c.pend === 'sto', 'STO')}{ind(c.pend === 'rcl', 'RCL')}
                                    {ind(c.hyp, 'hyp')}
                                    <span style={{ flex: 1 }} />
                                    {ind(c.angle === 'DEG', 'D')}{ind(c.angle === 'RAD', 'R')}{ind(c.angle === 'GRA', 'G')}
                                    {ind(c.fmt.k === 'Fix', 'FIX')}{ind(c.fmt.k === 'Sci', 'SCI')}
                                    <span>{c.upAvail ? '▲' : ' '}</span>
                                </div>
                                <div style={{ fontFamily: "'Lucida Console','Courier New',monospace", fontWeight: 700, fontSize: 15, height: 20, lineHeight: '20px', whiteSpace: 'pre', overflow: 'hidden', letterSpacing: '.02em' }}>
                                    {c.screen ? c.screen.lines[0] : textLine ?? (
                                        <>
                                            {c.tokens.map((t, i) => (
                                                <span key={i}>
                                                    {i === c.cursor && !c.shown && c.insert && <span ref={caretRef} className="calc-caret" style={caret} />}
                                                    {i === c.cursor && !c.shown && !c.insert
                                                        ? <span ref={caretRef} className="calc-caret-u" style={{ textDecoration: 'underline', textDecorationThickness: 2 }}>{showToken(t, 'MS')}</span>
                                                        : showToken(t, 'MS')}
                                                </span>
                                            ))}
                                            {c.cursor >= c.tokens.length && !c.shown && <span ref={caretRef} className="calc-caret" style={caret}>&nbsp;</span>}
                                        </>
                                    )}
                                </div>
                                <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', overflow: 'hidden' }}>
                                    {c.screen
                                        ? <span style={{ fontFamily: "'Lucida Console','Courier New',monospace", fontWeight: 700, fontSize: 15, whiteSpace: 'pre', marginRight: 'auto' }}>{c.screen.lines[1] ?? ''}</span>
                                        : seg !== null && (
                                            <>
                                                <SevenSeg text={seg} h={27} color={INK} />
                                                {exp !== null && (
                                                    <span style={{ display: 'inline-flex', alignItems: 'flex-start', alignSelf: 'stretch', marginLeft: 2 }}>
                                                        <span style={{ fontSize: 7, fontWeight: 800, alignSelf: 'flex-end', marginBottom: 2 }}>×10</span>
                                                        <SevenSeg text={(exp < 0 ? '-' : '') + String(Math.abs(exp)).padStart(2, '0')} h={14} color={INK} />
                                                    </span>
                                                )}
                                            </>
                                        )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* SHIFT ALPHA  (REPLAY)  MODE ON, then the four keys beside the disc */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', columnGap: 6, rowGap: 3, alignItems: 'end', margin: '0 3px 3px' }}>
                    <OvalKey label={<span style={{ color: ORANGE }}>SHIFT</span>} aria="shift" onPress={() => c.press(cmd('shift'))} />
                    <OvalKey label={<span style={{ color: PINK }}>ALPHA</span>} aria="alpha" onPress={() => c.press(cmd('alpha'))} />
                    <div style={{ gridColumn: '3 / span 2', gridRow: '1 / span 2', display: 'flex', justifyContent: 'center', alignItems: 'center', alignSelf: 'center' }}>
                        <Replay onPress={d => c.press(cmd(d))} />
                    </div>
                    <OvalKey label={<span><span style={{ color: '#e5e7eb' }}>MODE</span> <span style={{ color: ORANGE }}>CLR</span></span>} aria="mode"
                        onPress={() => c.pressKey({ main: 'MODE', act: cmd('mode'), sAct: cmd('clr') })} />
                    <OvalKey label={<span style={{ color: '#e5e7eb' }}>ON</span>} aria="on" onPress={() => c.press(cmd('on'))} />
                    {FN[0].map((k, i) => k && <div key={i} style={{ gridRow: 2, gridColumn: i + 1 }}><Key k={k} onPress={() => c.pressKey(k)} /></div>)}
                </div>

                <div style={{ display: 'grid', gap: 2, margin: '0 3px 14px' }}>
                    {FN.slice(1).map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                            {row.map((k, i) => k && <Key key={i} k={k} onPress={() => c.pressKey(k)} />)}
                        </div>
                    ))}
                </div>

                <div style={{ display: 'grid', gap: 4, margin: '0 3px' }}>
                    {NUM.map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                            {row.map((k, i) => <Key key={i} k={k} onPress={() => c.pressKey(k)} />)}
                        </div>
                    ))}
                </div>
                </div>
            </div>
            <style>{'@keyframes calcBlinkU{50%{text-decoration-color:transparent}} .calc-caret-u{animation:calcBlinkU 1s step-end infinite}'}</style>
        </CalcShell>
    );
}
