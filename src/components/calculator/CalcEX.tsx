import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CalcShell, StackFrac, usePress } from './CalcParts';
import { cmd, ins, showToken, useCalcEngine, type KeyDef } from './calcEngine';

/*
 * Look-alike of the black natural-display school calculator (fx-82EX layout): round SHIFT /
 * ALPHA / MENU / ON keys, diamond cursor pad, yellow DEL / AC, every key legend in place.
 * Name strip as on the real one (CASIO, fx-82EX, CLASSWIZ), at royy's request.
 */

const YEL = '#d8c548';
const PINK = '#ee4f86';
const LCD_INK = '#23271c';

const X = ({ sup, sub }: { sup?: ReactNode; sub?: ReactNode }) => (
    <span><span style={{ fontFamily: "'Times New Roman',serif", fontStyle: 'italic', fontSize: '1.2em' }}>x</span>{sup && <sup style={{ fontSize: '.62em' }}>{sup}</sup>}{sub}</span>
);
const Bx = ({ s = 7, fill = true }: { s?: number; fill?: boolean }) => (
    <span style={{ display: 'inline-block', width: s, height: s * 1.15, background: fill ? 'currentColor' : 'transparent', border: fill ? 0 : '1.2px solid currentColor', verticalAlign: 'middle', margin: '0 1px', borderRadius: 1 }} />
);
const FracIcon = ({ mixed }: { mixed?: boolean }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 1, verticalAlign: 'middle' }}>
        {mixed && <Bx s={4} />}
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', lineHeight: 0, gap: mixed ? 0.5 : 1.5 }}>
            <Bx s={mixed ? 3.5 : 6} fill={!mixed} /><span style={{ width: mixed ? 6 : 12, borderTop: `${mixed ? 1 : 1.5}px solid currentColor` }} /><Bx s={mixed ? 3.5 : 6} fill={!mixed} />
        </span>
    </span>
);

type K = KeyDef & { style?: 'fn' | 'num' | 'yel' };

const FN: (K | null)[][] = [
    [
        { main: <span style={{ fontSize: 9.5 }}>OPTN</span>, act: cmd('optn'), aria: 'options' },
        { main: <X sup="3" />, act: ins('³'), alpha: ':', aAct: ins(':'), aria: 'cube' },
        null, null,
        { main: 'Abs', act: ins('Abs('), aria: 'absolute value' },
        { main: <span>log<Bx s={5} /><Bx s={7} fill={false} /></span>, act: ins('logₐ('), aria: 'log to base a' },
    ],
    [
        { main: <FracIcon />, act: ins('⌟'), shift: <FracIcon mixed />, sAct: ins('⌟'), aria: 'fraction' },
        { main: <span>√<Bx /></span>, act: ins('√('), shift: <span>∛<Bx s={6} /></span>, sAct: ins('∛('), aria: 'square root' },
        { main: <X sup="2" />, act: ins('²'), aria: 'square' },
        { main: <X sup={<Bx s={6} />} />, act: ins('^('), shift: <span><Bx s={5} />√<Bx s={6} /></span>, sAct: ins('ˣ√('), aria: 'power' },
        { main: 'log', act: ins('log('), shift: <span>10<sup><Bx s={5} /></sup></span>, sAct: ins('10^('), aria: 'log' },
        { main: 'ln', act: ins('ln('), shift: <span style={{ fontFamily: "'Times New Roman',serif", fontStyle: 'italic' }}>e<sup><Bx s={5} /></sup></span>, sAct: ins('e^('), aria: 'natural log' },
    ],
    [
        { main: '(−)', act: ins('−'), alpha: 'A', aAct: ins('⟨A⟩'), aria: 'negative' },
        { main: <span style={{ letterSpacing: 1 }}>°′″</span>, act: cmd('dms'), shift: 'FACT', sAct: cmd('fact'), alpha: 'B', aAct: ins('⟨B⟩'), aria: 'degrees minutes seconds' },
        { main: <X sup="-1" />, act: ins('⁻¹'), shift: <span><i style={{ fontFamily: 'serif' }}>x</i>!</span>, sAct: ins('!'), alpha: 'C', aAct: ins('⟨C⟩'), aria: 'reciprocal' },
        { main: 'sin', act: ins('sin('), shift: <span>sin<sup>-1</sup></span>, sAct: ins('sin⁻¹('), alpha: 'D', aAct: ins('⟨D⟩') },
        { main: 'cos', act: ins('cos('), shift: <span>cos<sup>-1</sup></span>, sAct: ins('cos⁻¹('), alpha: 'E', aAct: ins('⟨E⟩') },
        { main: 'tan', act: ins('tan('), shift: <span>tan<sup>-1</sup></span>, sAct: ins('tan⁻¹('), alpha: 'F', aAct: ins('⟨F⟩') },
    ],
    [
        { main: 'STO', act: cmd('sto'), shift: 'RECALL', sAct: cmd('recall'), aria: 'store' },
        { main: 'ENG', act: cmd('eng'), shift: '←', sAct: cmd('engBack'), aria: 'engineering' },
        { main: '(', act: ins('('), aria: 'open bracket' },
        { main: ')', act: ins(')'), shift: ',', sAct: ins(','), alpha: <i style={{ fontFamily: 'serif' }}>x</i>, aAct: ins('⟨X⟩'), aria: 'close bracket' },
        { main: 'S⇔D', act: cmd('sd'), shift: <span style={{ fontSize: 6.5 }}>a<sup>b</sup>⁄<sub>c</sub>⇔<sup>d</sup>⁄<sub>c</sub></span>, sAct: cmd('abcdc'), alpha: <i style={{ fontFamily: 'serif' }}>y</i>, aAct: ins('⟨Y⟩'), aria: 'fraction or decimal' },
        { main: 'M+', act: cmd('mplus'), shift: 'M−', sAct: cmd('mminus'), alpha: 'M', aAct: ins('⟨M⟩'), aria: 'memory plus' },
    ],
];

const NUM: K[][] = [
    [
        { main: '7', act: ins('7'), style: 'num' }, { main: '8', act: ins('8'), style: 'num' },
        { main: '9', act: ins('9'), shift: 'RESET', sAct: cmd('reset'), style: 'num' },
        { main: 'DEL', act: cmd('del'), shift: 'INS', sAct: cmd('ins'), alpha: 'UNDO', aAct: cmd('undo'), style: 'yel', aria: 'delete' },
        { main: 'AC', act: cmd('ac'), shift: 'OFF', sAct: cmd('off'), style: 'yel', aria: 'all clear' },
    ],
    [
        { main: '4', act: ins('4'), style: 'num' }, { main: '5', act: ins('5'), style: 'num' }, { main: '6', act: ins('6'), style: 'num' },
        { main: '×', act: ins('×'), shift: 'nPr', sAct: ins('P'), style: 'num', aria: 'times' },
        { main: '÷', act: ins('÷'), shift: 'nCr', sAct: ins('C'), style: 'num', aria: 'divide' },
    ],
    [
        { main: '1', act: ins('1'), style: 'num' }, { main: '2', act: ins('2'), style: 'num' }, { main: '3', act: ins('3'), style: 'num' },
        { main: '+', act: ins('+'), shift: 'Pol', sAct: ins('Pol('), style: 'num', aria: 'plus' },
        { main: '−', act: ins('−'), shift: 'Rec', sAct: ins('Rec('), style: 'num', aria: 'minus' },
    ],
    [
        { main: '0', act: ins('0'), shift: 'Rnd', sAct: ins('Rnd('), style: 'num' },
        { main: '•', act: ins('.'), shift: 'Ran#', sAct: ins('Ran#'), alpha: 'RanInt', aAct: ins('RanInt#('), style: 'num', aria: 'point' },
        { main: <span style={{ fontSize: 14 }}>×10<sup style={{ fontFamily: "'Times New Roman',serif", fontStyle: 'italic' }}>x</sup></span>, act: ins('ᴇ'), shift: 'π', sAct: ins('π'), alpha: <i style={{ fontFamily: 'serif' }}>e</i>, aAct: ins('e'), style: 'num', aria: 'times ten to the power' },
        { main: 'Ans', act: ins('Ans'), shift: '%', sAct: ins('%'), style: 'num' },
        { main: '=', act: cmd('eq'), shift: '≈', sAct: cmd('approx'), style: 'num', aria: 'equals' },
    ],
];

function Legend({ k, small }: { k: KeyDef; small?: boolean }) {
    return (
        <div style={{ display: 'flex', justifyContent: k.shift && k.alpha ? 'space-between' : 'center', alignItems: 'flex-end', height: 11, fontSize: small ? 7.5 : 8, fontWeight: 700, lineHeight: '10px', padding: '0 2px', whiteSpace: 'nowrap', gap: 2 }}>
            {k.shift && <span style={{ color: YEL }}>{k.shift}</span>}
            {k.alpha && <span style={{ color: PINK, marginLeft: k.shift ? 0 : 'auto', marginRight: k.shift ? 0 : 2 }}>{k.alpha}</span>}
        </div>
    );
}

function Key({ k, onPress }: { k: K; onPress: () => void }) {
    const { down, handlers } = usePress();
    const big = k.style === 'num' || k.style === 'yel';
    const face: CSSProperties = k.style === 'yel'
        ? { background: 'linear-gradient(#ffd93a,#eab308 70%,#d49d06)', color: '#1a1a1a', fontSize: 15, fontWeight: 800 }
        : big
            ? { background: 'linear-gradient(#2f3033,#131315 75%)', color: '#f4f4f5', fontSize: 18, fontWeight: 700 }
            : { background: 'linear-gradient(#55575b,#303235 70%,#26272a)', color: '#fafafa', fontSize: 11, fontWeight: 700 };
    return (
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <Legend k={k} small={!big} />
            <button type="button" aria-label={k.aria ?? (typeof k.main === 'string' ? k.main : 'key')} onClick={onPress} {...handlers}
                style={{
                    ...face, height: big ? 29 : 21, border: '1px solid #0b0b0c', borderRadius: big ? 6 : 5, padding: 0, cursor: 'pointer',
                    fontFamily: "'Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif", whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: down ? 'inset 0 2px 3px rgba(0,0,0,.6)' : '0 2px 0 #050505, 0 3px 3px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.18)',
                    transform: down ? 'translateY(2px)' : 'none',
                }}>{k.main}</button>
        </div>
    );
}

/** The round black keys at the top, with brushed-metal centres. */
function RoundKey({ label, onPress, aria }: { label: ReactNode; onPress: () => void; aria: string }) {
    const { down, handlers } = usePress();
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ height: 12, fontSize: 8, fontWeight: 800, whiteSpace: 'nowrap', lineHeight: '12px' }}>{label}</div>
            <button type="button" aria-label={aria} onClick={onPress} {...handlers}
                style={{
                    width: 27, height: 27, borderRadius: '50%', border: '1px solid #050505', padding: 0, cursor: 'pointer',
                    background: 'conic-gradient(from 20deg,#2a2b2e,#6b6d72,#26272a,#5d5f63,#232427,#6b6d72,#2a2b2e)',
                    boxShadow: down ? 'inset 0 2px 3px rgba(0,0,0,.7)' : '0 2px 0 #050505, 0 3px 4px rgba(0,0,0,.5)', transform: down ? 'translateY(1px)' : 'none',
                }} />
        </div>
    );
}

function DPad({ onPress }: { onPress: (c: 'up' | 'down' | 'left' | 'right') => void }) {
    const seg = (c: 'up' | 'down' | 'left' | 'right', d: string, aria: string) => (
        <path key={c} d={d} onClick={() => onPress(c)} role="button" aria-label={aria} style={{ cursor: 'pointer' }}
            fill="url(#exPad)" stroke="#050505" strokeWidth="1" />
    );
    return (
        <svg viewBox="0 0 100 62" width="100" height="62" style={{ display: 'block', filter: 'drop-shadow(0 2px 1px #000)' }}>
            <defs>
                <linearGradient id="exPad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a5c60" /><stop offset=".55" stopColor="#2c2d30" /><stop offset="1" stopColor="#1c1d1f" /></linearGradient>
            </defs>
            <path d="M50 1 L97 25 Q100 31 97 37 L50 61 L3 37 Q0 31 3 25 Z" fill="#141416" />
            {seg('up', 'M50 4 L80 19 L63 27 Q50 22 37 27 L20 19 Z', 'cursor up (previous sum)')}
            {seg('down', 'M50 58 L80 43 L63 35 Q50 40 37 35 L20 43 Z', 'cursor down')}
            {seg('left', 'M6 28 L18 21 L35 29 Q31 31 35 33 L18 41 L6 34 Q3 31 6 28 Z', 'cursor left')}
            {seg('right', 'M94 28 L82 21 L65 29 Q69 31 65 33 L82 41 L94 34 Q97 31 94 28 Z', 'cursor right')}
            <ellipse cx="50" cy="31" rx="11" ry="6" fill="#1d1e20" />
            <path d="M46 9 L54 9 L52 13 L48 13 Z" fill="#cfd2d6" opacity=".55" />
        </svg>
    );
}

export default function CalcEX({ onClose }: { onClose: () => void }) {
    const c = useCalcEngine('EX', onClose);
    const caretRef = useRef<HTMLSpanElement>(null);
    useEffect(() => { caretRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [c.tokens, c.cursor]);

    const out = c.out;
    const ind = (on: boolean, t: ReactNode) => <span style={{ visibility: on ? 'visible' : 'hidden' }}>{t}</span>;

    return (
        <CalcShell width={262} label="CASIO fx-82EX scientific calculator" onClose={onClose}>
            <div style={{ padding: '10px 10px 14px', borderRadius: '30px 30px 22px 22px', background: 'linear-gradient(90deg,#141516,#2b2c2f 8%,#2e2f32 92%,#141516)', boxShadow: '0 18px 40px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.12), 0 0 0 1px #000' }}>
                {/* name strip */}
                <div style={{ position: 'relative', height: 54, margin: '0 6px' }}>
                    <span style={{ position: 'absolute', left: 4, top: 6, fontFamily: "'Arial Black','Arial Bold',Arial,sans-serif", fontWeight: 900, fontSize: 16, letterSpacing: '.06em', color: '#d4d4d8', transform: 'scaleX(1.18)', transformOrigin: 'left' }}>CASIO</span>
                    <span style={{ position: 'absolute', right: 4, top: 8, fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 700, fontSize: 12, color: '#d4d4d8' }}>fx-82EX</span>
                    <span style={{ position: 'absolute', left: 0, right: 0, top: 34, textAlign: 'center', fontFamily: "'Courier New',monospace", fontWeight: 700, fontSize: 13, letterSpacing: '.28em', color: '#d14a74' }}>CLASSWIZ</span>
                </div>

                {/* LCD */}
                <div style={{ margin: '0 6px 12px', padding: 5, background: '#0e0f10', borderRadius: 6, boxShadow: 'inset 0 1px 3px #000, 0 1px 0 rgba(255,255,255,.08)' }}>
                    <div style={{ height: 96, background: 'linear-gradient(#a7ac93,#979c83)', borderRadius: 2, padding: '2px 6px 4px', boxSizing: 'border-box', color: LCD_INK, fontFamily: "'Segoe UI','DejaVu Sans',Arial,sans-serif", display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: 'inset 0 2px 5px rgba(0,0,0,.35)' }}>
                        {c.off ? null : (
                            <>
                                <div style={{ display: 'flex', gap: 5, fontSize: 8.5, height: 11, lineHeight: '11px', fontWeight: 700 }}>
                                    {ind(c.shift, <span style={{ background: LCD_INK, color: '#a3a88f', padding: '0 1px' }}>S</span>)}
                                    {ind(c.alpha, <span style={{ background: LCD_INK, color: '#a3a88f', padding: '0 1px' }}>A</span>)}
                                    {ind(c.vars.M !== 0, 'M')}
                                    {ind(c.pend === 'sto', 'STO')}
                                    {ind(c.wrap, 'INS')}
                                    <span>{c.angle === 'DEG' ? 'D' : c.angle === 'RAD' ? 'R' : 'G'}</span>
                                    {c.fmt.k !== 'Norm' && <span>{c.fmt.k.toUpperCase()}</span>}
                                    <span style={{ flex: 1 }} />
                                    <span style={{ fontSize: 8 }}>Math</span>
                                    {ind(c.upAvail, '▲')}
                                </div>
                                {c.screen ? (
                                    <div style={{ fontSize: 12, lineHeight: '16px', paddingTop: 2 }}>
                                        {c.screen.lines.map((l, i) => <div key={i} style={{ whiteSpace: 'pre' }}>{l}</div>)}
                                    </div>
                                ) : (
                                    <>
                                        <div style={{ fontSize: 15, height: 22, lineHeight: '22px', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                                            {c.tokens.map((t, i) => (
                                                <span key={i}>
                                                    {i === c.cursor && !c.shown && <span ref={caretRef} className="calc-caret" style={{ borderLeft: `1.5px solid ${LCD_INK}`, marginRight: -1.5 }} />}
                                                    {showToken(t, 'EX')}
                                                </span>
                                            ))}
                                            {c.cursor >= c.tokens.length && !c.shown && <span ref={caretRef} className="calc-caret" style={{ borderLeft: `1.5px solid ${LCD_INK}` }}>&nbsp;</span>}
                                        </div>
                                        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', whiteSpace: 'nowrap', overflow: 'hidden', fontSize: 22 }}>
                                            {out.kind === 'num' && <span>{out.mant}{out.exp !== null && <span>×10<sup style={{ fontSize: 13 }}>{out.exp}</sup></span>}</span>}
                                            {out.kind === 'frac' && <span style={{ display: 'inline-flex', alignItems: 'center' }}>{out.neg && '−'}{out.whole !== null && <span>{out.whole}</span>}<StackFrac num={out.num} den={out.den} size={out.whole !== null ? 14 : 17} color={LCD_INK} /></span>}
                                            {out.kind === 'text' && <span style={{ fontSize: out.text.includes('ERROR') ? 15 : 19 }}>{out.text}</span>}
                                            {out.kind === 'pair' && <span style={{ fontSize: 14 }}>{out.a[0]}={out.a[1]}, {out.b[0]}={out.b[1]}</span>}
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* round keys, cursor pad and the row beside it */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', columnGap: 5, rowGap: 2, alignItems: 'end', margin: '0 2px 3px' }}>
                    <RoundKey label={<span style={{ color: YEL }}>SHIFT</span>} aria="shift" onPress={() => c.press(cmd('shift'))} />
                    <RoundKey label={<span style={{ color: PINK }}>ALPHA</span>} aria="alpha" onPress={() => c.press(cmd('alpha'))} />
                    <div style={{ gridColumn: '3 / span 2', gridRow: '1 / span 2', display: 'flex', justifyContent: 'center', alignItems: 'center', alignSelf: 'center' }}>
                        <DPad onPress={d => c.press(cmd(d))} />
                    </div>
                    <RoundKey label={<span><span style={{ color: '#e5e7eb' }}>MENU</span> <span style={{ color: YEL }}>SETUP</span></span>} aria="menu"
                        onPress={() => c.pressKey({ main: 'MENU', act: cmd('menu'), sAct: cmd('setup') })} />
                    <RoundKey label={<span style={{ color: '#e5e7eb' }}>ON</span>} aria="on" onPress={() => c.press(cmd('on'))} />
                    {FN[0].map((k, i) => k && <div key={i} style={{ gridRow: 2, gridColumn: i + 1 }}><Key k={k} onPress={() => c.pressKey(k)} /></div>)}
                </div>

                {/* function keys */}
                <div style={{ display: 'grid', gap: 2, margin: '0 2px 8px' }}>
                    {FN.slice(1).map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 5 }}>
                            {row.map((k, i) => k && <Key key={i} k={k} onPress={() => c.pressKey(k)} />)}
                        </div>
                    ))}
                </div>

                {/* number keys */}
                <div style={{ display: 'grid', gap: 3, margin: '0 2px' }}>
                    {NUM.map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
                            {row.map((k, i) => <Key key={i} k={k} onPress={() => c.pressKey(k)} />)}
                        </div>
                    ))}
                </div>
                <div style={{ height: 10, margin: '8px 6px 0', borderRadius: 4, background: 'repeating-linear-gradient(60deg,#1f2022 0 3px,#2a2b2e 3px 6px)', opacity: .8 }} />
            </div>
        </CalcShell>
    );
}
