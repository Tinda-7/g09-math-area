import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { labTheme } from './theme/labTheme';
import { ActivityMenu, PanelChevron, ProcedurePanel, ResetButton, ShapePicker, SidePanel, SliderCard } from './components/lab/LabKit';
import { useSolidLab } from './components/solids/SolidLab';
import { usePolygonLab } from './components/polygons/PolygonLab';
import { useCircleLab } from './components/circles/CircleLab';
import { PRISM_IDS, SOLID_IDS } from './components/solids/solidSpecs';

type Stage = 'polygons' | 'solids' | 'circles';
const stages: { id: Stage; title: string }[] = [
  { id: 'polygons', title: 'Activity 1 · Regular polygons' },
  { id: 'solids', title: 'Activity 2 · Solids' },
  { id: 'circles', title: 'Activity 3 · Circle parts' },
];

/** Screen width band: wide = three columns; medium = canvas + calculation, procedure slides in; narrow = stacked (phones). */
type Band = 'wide' | 'medium' | 'narrow';
const bandOf = (w: number): Band => (w >= 1000 ? 'wide' : w >= 700 ? 'medium' : 'narrow');
function useBand() {
  const [band, setBand] = useState<Band>(() => bandOf(window.innerWidth));
  useEffect(() => {
    const on = () => setBand(bandOf(window.innerWidth));
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return band;
}

export default function App() {
  const [stage, setStage] = useState<Stage>('polygons');
  const [done, setDone] = useState<string[]>([]);
  const band = useBand();
  const [showProcedure, setShowProcedure] = useState(() => bandOf(window.innerWidth) === 'wide');
  useEffect(() => { setShowProcedure(band === 'wide'); }, [band]);
  const docked = band === 'wide';                       // procedure is a column; otherwise it slides over the canvas
  const canvasRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [stack, setStack] = useState(false);   // slider card moves below the dropdown when the canvas is too narrow for both side by side
  // The drawing is centred on the canvas. Only if it would reach under the slider card is it
  // pushed down to start just below the card (it never shifts sideways, so this can't oscillate).
  const [topPad, setTopPad] = useState(58);
  const getCanvas = () => canvasRef.current;
  const markDone = (id: Stage) => setDone(d => d.includes(id) ? d : [...d, id]);
  const labs = {
    polygons: usePolygonLab(getCanvas, () => markDone('polygons')),
    solids: useSolidLab([...PRISM_IDS, ...SOLID_IDS], getCanvas, () => markDone('solids')),
    circles: useCircleLab(getCanvas, () => markDone('circles')),
  };
  const lab = labs[stage];
  const stageTitle = stages.find(s => s.id === stage)!.title;

  useLayoutEffect(() => {
    const fit = () => {
      const frame = canvasRef.current, card = controlsRef.current, drawing = drawingRef.current;
      if (!frame || !card || !drawing) return;
      const f = frame.getBoundingClientRect(), c = card.getBoundingClientRect(), d = drawing.getBoundingClientRect();
      const pk = pickerRef.current?.getBoundingClientRect();
      if (pk) { const clash = pk.right + 10 > c.left; setStack(st => (st === clash ? st : clash)); }
      const free = (frame.clientHeight - d.height) / 2;            // top gap when simply centred
      const needed = c.bottom - f.top + 12;                          // gap that clears the card
      const under = d.right > c.left - 12;                           // drawing reaches the card's column
      const pad = Math.max(58, under && free < needed ? needed : 58);
      setTopPad(p => (Math.abs(p - pad) > 1 ? pad : p));
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (drawingRef.current) ro.observe(drawingRef.current);
    if (canvasRef.current) ro.observe(canvasRef.current);
    if (controlsRef.current) ro.observe(controlsRef.current);
    if (pickerRef.current) ro.observe(pickerRef.current);
    return () => ro.disconnect();
  }, [stage, showProcedure, band]);

  const procedure = <ProcedurePanel topic={stageTitle} steps={lab.procedure} active={lab.active} done={lab.solved} headerRight={<PanelChevron open onToggle={() => setShowProcedure(false)} />} />;
  const vars = {
    '--proc-w': docked ? 'clamp(15.5rem, 20vw, 18.5rem)' : 'min(18.5rem, 86vw)',
    '--side-w': band === 'narrow' ? '100%' : band === 'medium' ? '17rem' : 'clamp(16rem, 21vw, 18.5rem)',
  } as CSSProperties;
  const narrow = band === 'narrow';
  return <main className={narrow ? 'lab-main lab-narrow' : 'lab-main'} style={{ ...vars, display: 'flex', flexDirection: narrow ? 'column' : 'row', overflow: narrow ? 'visible' : 'hidden', background: '#fff', color: '#0f172a', fontFamily: labTheme.font }}>
      <style>{'html,body{margin:0} .lab-main{height:100vh;height:100dvh} .lab-main.lab-narrow{height:auto;min-height:100vh} .lab-narrow .lab-canvas-section{height:72vh;height:72dvh;min-height:26rem;flex:none !important}'}</style>
      {showProcedure && docked && procedure}
      {showProcedure && !docked && (
        <>
          <div onClick={() => setShowProcedure(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.35)', zIndex: 900 }} />
          <div style={{ position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 901, boxShadow: '0 0 30px rgba(0,0,0,.3)', display: 'flex' }}>{procedure}</div>
        </>
      )}
      <section className="lab-canvas-section" style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div ref={canvasRef} style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        {lab.ruler}
        {/* Controls float on the canvas but stay put: they belong to the non-scrolling frame, not to the drawing. */}
        <div ref={pickerRef} style={{ position: 'absolute', top: 10, left: 10, zIndex: 61, display: 'flex', gap: 8, alignItems: 'center' }}>
          {(!showProcedure || !docked) && <PanelChevron open={false} onToggle={() => setShowProcedure(true)} />}
          <ShapePicker key={stage} items={lab.picker.items} current={lab.picker.current} onSelect={lab.picker.onSelect} />
        </div>
        <div ref={controlsRef} style={{ position: 'absolute', top: stack ? 58 : 10, right: narrow ? 10 : 18, zIndex: 60, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          <ResetButton onClick={lab.reset} />
          <SliderCard>{lab.sliders}</SliderCard>
        </div>
        <div style={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 0, overflow: 'auto', backgroundColor: '#fffdf5', backgroundImage: 'linear-gradient(#d7e3f244 1px, transparent 1px),linear-gradient(90deg,#d7e3f244 1px,transparent 1px)', backgroundSize: '24px 24px' }}>
          {/* The drawing is laid out in the space left of the slider card and below the dropdown, so the floating controls never cover it. */}
          <div className="lab-canvas" style={{ width: 'max-content', minWidth: '100%', boxSizing: 'border-box', minHeight: '100%', padding: `${topPad}px 24px 70px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            {/* Text wraps to the drawing's width instead of stretching the canvas. */}
            <style>{'.lab-canvas p { width: 0; min-width: 100%; box-sizing: border-box; }'}</style>
            <div ref={drawingRef}>{lab.canvas}</div>
          </div>
        </div>
        </div>
      </section>
      <SidePanel title="CALCULATION" headerTop={<ActivityMenu items={stages.map(s => ({ id: s.id, name: s.title.replace(/^Activity \d+ · /, '') }))} current={stage} completed={done} onSelect={id => setStage(id as Stage)} />}>{lab.panel}</SidePanel>
  </main>;
}
