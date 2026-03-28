'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useSimEngine } from '@/hooks/useSimEngine';
import SliderControl from './SliderControl';
import StatBadge from './StatBadge';

// ─────────────────────────────────────────────
//  Colour palette (matches globals.css tokens)
// ─────────────────────────────────────────────
const C = {
  bg:          '#0a0e1a',
  bgCard:      '#131929',
  bgPanel:     '#1a2040',
  border:      'rgba(99,140,255,0.18)',
  blue:        '#4f8eff',
  cyan:        '#00d4ff',
  green:       '#00e5a0',
  amber:       '#ffb938',
  purple:      '#a855f7',
  red:         '#ff4f6e',
  textPri:     '#e8eeff',
  textSec:     '#8899cc',
  textMuted:   '#4a5580',
};

// Particle colour gradient based on age
function particleColour(age: number, maxAge: number): string {
  const t = Math.min(age / maxAge, 1);
  // Fresh = cyan-blue, old = purple/dim
  const r = Math.round(79  + t * (168 - 79));
  const g = Math.round(212 - t * (212 - 85));
  const b = Math.round(255);
  const a = 1 - t * 0.55;
  return `rgba(${r},${g},${b},${a})`;
}

export default function MCSimulator() {
  const channelRef = useRef<HTMLCanvasElement>(null);
  const signalRef  = useRef<HTMLCanvasElement>(null);
  const headerRef  = useRef<HTMLElement>(null);
  const rafRef     = useRef<number>(0);

  // ── Simulation parameters (controlled by sliders) ──────────────────
  const [nMolecules, setNMolecules]   = useState(150);
  const [diffCoeff,  setDiffCoeff]    = useState(0.8);
  const [drift,      setDrift]        = useState(1.2);
  const [threshold,  setThreshold]    = useState(18);
  const [paused,     setPaused]       = useState(false);
  const [speed,      setSpeed]        = useState(1);

  // ── Live read-out stats ─────────────────────────────────────────────
  const [liveStats, setLiveStats] = useState({
    rxConc: 0,
    bit: 0,
    detected: '0',
    ber: '0.00',
    frame: 0,
    particles: 0,
  });

  // ── Simulation engine (headless state) ─────────────────────────────
  const sim = useSimEngine({ nMolecules, diffCoeff, drift, threshold });

  // Expose pause / reset to engine
  const pausedRef  = useRef(false);
  const speedRef   = useRef(1);
  pausedRef.current = paused;
  speedRef.current  = speed;

  // ─────────────────────────────────────────────────────────────────────
  //  DRAW – Channel canvas
  // ─────────────────────────────────────────────────────────────────────
  const drawChannel = useCallback(() => {
    const canvas = channelRef.current;
    if (!canvas) return;
    const ctx   = canvas.getContext('2d')!;
    // Use CSS pixel dimensions — canvas.width is physical pixels (×DPR), but
    // after ctx.setTransform(dpr,…) all draw calls expect CSS pixel coords.
    const W     = canvas.clientWidth  || canvas.offsetWidth;
    const H     = canvas.clientHeight || canvas.offsetHeight;
    const state = sim.stateRef.current;

    // Background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = 'rgba(79,142,255,0.04)';
    ctx.lineWidth   = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Channel boundary guides
    const chTop    = H * 0.15;
    const chBottom = H * 0.85;
    ctx.strokeStyle = 'rgba(79,142,255,0.18)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, chTop);    ctx.lineTo(W, chTop);    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, chBottom); ctx.lineTo(W, chBottom); ctx.stroke();
    ctx.setLineDash([]);

    // Channel label
    ctx.fillStyle  = C.textMuted;
    ctx.font       = '11px JetBrains Mono, monospace';
    ctx.fillText('DIFFUSION CHANNEL  (fluid drift  →)', 60, chTop - 8);

    // ── Particles ──────────────────────────────────────────────────────
    const particles = state.particles;
    const maxAge    = 300;

    for (const p of particles) {
      const px  = (p.x / state.channelLength) * W;
      const py  = H * 0.5 + (p.y / (state.channelWidth * 0.5)) * (H * 0.35);

      // Glow ring
      const grad = ctx.createRadialGradient(px, py, 0, px, py, 6);
      const col  = particleColour(p.age, maxAge);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = particleColour(p.age, maxAge * 0.5);
      ctx.fill();
    }

    // ── Receiver zone ──────────────────────────────────────────────────
    const rxX  = (state.rxPosition / state.channelLength) * W;
    const rxH  = (chBottom - chTop) * 0.85;
    const rxW  = W * 0.045;
    const rxY  = H * 0.5 - rxH / 2;

    const rxGrad = ctx.createLinearGradient(rxX - rxW / 2, 0, rxX + rxW / 2, 0);
    rxGrad.addColorStop(0, 'rgba(0,229,160,0)');
    rxGrad.addColorStop(0.3, 'rgba(0,229,160,0.12)');
    rxGrad.addColorStop(0.7, 'rgba(0,229,160,0.12)');
    rxGrad.addColorStop(1, 'rgba(0,229,160,0)');
    ctx.fillStyle = rxGrad;
    ctx.fillRect(rxX - rxW / 2, rxY, rxW, rxH);

    ctx.strokeStyle = 'rgba(0,229,160,0.6)';
    ctx.lineWidth   = 1.5;
    ctx.strokeRect(rxX - rxW / 2, rxY, rxW, rxH);

    // RX label
    ctx.fillStyle  = C.green;
    ctx.font       = 'bold 11px JetBrains Mono, monospace';
    ctx.textAlign  = 'center';
    ctx.fillText('RX', rxX, rxY - 8);
    ctx.textAlign  = 'left';

    // ── Transmitter ────────────────────────────────────────────────────
    const txX   = 20;
    const txY   = H * 0.5;
    const isTx1 = state.currentBit === 1 && state.txActive;

    // TX glow
    if (isTx1) {
      const txGlow = ctx.createRadialGradient(txX, txY, 0, txX, txY, 38);
      txGlow.addColorStop(0, 'rgba(0,212,255,0.25)');
      txGlow.addColorStop(1, 'rgba(0,212,255,0)');
      ctx.beginPath();
      ctx.arc(txX, txY, 38, 0, Math.PI * 2);
      ctx.fillStyle = txGlow;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(txX, txY, 10, 0, Math.PI * 2);
    ctx.fillStyle = isTx1 ? C.cyan : C.bgPanel;
    ctx.fill();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth   = 2;
    ctx.stroke();

    // TX label
    ctx.fillStyle  = C.cyan;
    ctx.font       = 'bold 11px JetBrains Mono, monospace';
    ctx.textAlign  = 'center';
    ctx.fillText('TX', txX, txY - 18);
    ctx.textAlign  = 'left';

    // ── Time-slot progress bar ─────────────────────────────────────────
    const slotW    = W - 40;
    const slotProg = state.slotTimer / state.slotDuration;
    const barY     = H - 14;

    ctx.fillStyle  = 'rgba(79,142,255,0.08)';
    ctx.fillRect(20, barY, slotW, 5);
    ctx.fillStyle  = `rgba(${state.currentBit ? '0,212,255' : '79,142,255'},0.7)`;
    ctx.fillRect(20, barY, slotW * slotProg, 5);

    // Current bit overlay
    ctx.fillStyle = state.currentBit === 1 ? C.cyan : C.textMuted;
    ctx.font      = 'bold 12px JetBrains Mono, monospace';
    ctx.fillText(`BIT: ${state.currentBit}  SLOT: ${state.symbolIndex + 1}/${state.sequence.length}`, W / 2 - 70, barY - 6);

    // ── Binary sequence display ────────────────────────────────────────
    const seqStartX = W / 2 - (state.sequence.length * 22) / 2;
    for (let i = 0; i < state.sequence.length; i++) {
      const bx   = seqStartX + i * 22;
      const isCur = i === state.symbolIndex;
      ctx.fillStyle = isCur
        ? (state.sequence[i] ? C.cyan : C.textMuted)
        : (state.sequence[i] ? 'rgba(0,212,255,0.3)' : 'rgba(100,116,139,0.25)');
      ctx.fillRect(bx, 8, 18, 18);
      ctx.fillStyle = isCur ? C.bg : C.textMuted;
      ctx.font      = `bold ${isCur ? 11 : 10}px JetBrains Mono`;
      ctx.textAlign = 'center';
      ctx.fillText(String(state.sequence[i]), bx + 9, 21);
    }
    ctx.textAlign = 'left';

    ctx.fillStyle = C.textMuted;
    ctx.font      = '10px Inter, sans-serif';
    ctx.fillText('TX SEQUENCE →', seqStartX - 95, 20);
  }, [sim]);

  // ─────────────────────────────────────────────────────────────────────
  //  DRAW – Signal canvas
  // ─────────────────────────────────────────────────────────────────────
  const drawSignal = useCallback(() => {
    const canvas = signalRef.current;
    if (!canvas) return;
    const ctx  = canvas.getContext('2d')!;
    // CSS pixel dimensions (same reason as drawChannel above)
    const W    = canvas.clientWidth  || canvas.offsetWidth;
    const H    = canvas.clientHeight || canvas.offsetHeight;
    const state = sim.stateRef.current;
    const hist  = state.rxHistory;

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    // Grid
    const padL = 52, padR = 20, padT = 28, padB = 36;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    // Y-axis grid lines
    const yTicks = 5;
    ctx.strokeStyle = 'rgba(79,142,255,0.06)';
    ctx.lineWidth   = 1;
    for (let i = 0; i <= yTicks; i++) {
      const y = padT + (plotH / yTicks) * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(79,142,255,0.25)';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    const maxConc = Math.max(state.concScale, 1);

    // Y-axis labels
    ctx.fillStyle  = C.textMuted;
    ctx.font       = '10px JetBrains Mono, monospace';
    ctx.textAlign  = 'right';
    for (let i = 0; i <= yTicks; i++) {
      const val = maxConc - (maxConc / yTicks) * i;
      const y   = padT + (plotH / yTicks) * i;
      ctx.fillText(String(Math.round(val)), padL - 6, y + 4);
    }
    ctx.textAlign = 'left';

    // Y axis title
    ctx.save();
    ctx.fillStyle = C.textSec;
    ctx.font      = '11px Inter, sans-serif';
    ctx.translate(12, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Molecules in RX', 0, 0);
    ctx.restore();

    // X axis label
    ctx.fillStyle = C.textSec;
    ctx.font      = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Time  (frames)', padL + plotW / 2, H - 4);
    ctx.textAlign = 'left';

    if (hist.length < 2) return;

    const maxPts = 400;
    const view   = hist.slice(-maxPts);
    const dx     = plotW / maxPts;

    // ── Threshold line ─────────────────────────────────────────────────
    const thY = padT + plotH - (threshold / maxConc) * plotH;
    ctx.strokeStyle = 'rgba(255,185,56,0.7)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, thY);
    ctx.lineTo(padL + plotW, thY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle  = C.amber;
    ctx.font       = '10px JetBrains Mono, monospace';
    ctx.fillText(`θ=${threshold}`, padL + plotW + 2, thY + 4);

    // ── Bit-boundary vertical markers ─────────────────────────────────
    const slotFrames = state.slotDuration;
    const startI     = Math.max(0, state.frame - maxPts);
    ctx.strokeStyle  = 'rgba(79,142,255,0.18)';
    ctx.lineWidth    = 1;
    for (let i = 0; i < maxPts; i++) {
      const absI = startI + i;
      if (absI % slotFrames === 0) {
        const x = padL + i * dx;
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
      }
    }

    // ── Signal area fill ───────────────────────────────────────────────
    ctx.beginPath();
    ctx.moveTo(padL, padT + plotH);
    for (let i = 0; i < view.length; i++) {
      const x = padL + (maxPts - view.length + i) * dx;
      const y = padT + plotH - (Math.min(view[i].conc, maxConc) / maxConc) * plotH;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.lineTo(padL + (maxPts - 1) * dx, padT + plotH);
    ctx.closePath();

    const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    areaGrad.addColorStop(0, 'rgba(0,212,255,0.18)');
    areaGrad.addColorStop(1, 'rgba(0,212,255,0.01)');
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // ── Signal line ────────────────────────────────────────────────────
    ctx.beginPath();
    for (let i = 0; i < view.length; i++) {
      const x = padL + (maxPts - view.length + i) * dx;
      const y = padT + plotH - (Math.min(view[i].conc, maxConc) / maxConc) * plotH;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth   = 2;
    ctx.lineJoin    = 'round';
    ctx.stroke();

    // ── Ideal CSK reference (step function based on sent bits) ─────────
    ctx.strokeStyle = 'rgba(255,79,110,0.45)';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    let firstIdeal = true;
    for (let i = 0; i < view.length; i++) {
      const x    = padL + (maxPts - view.length + i) * dx;
      const ideal = view[i].idealBit * (maxConc * 0.75);
      const y    = padT + plotH - (ideal / maxConc) * plotH;
      if (firstIdeal) { ctx.moveTo(x, y); firstIdeal = false; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // ── Legend ─────────────────────────────────────────────────────────
    const lx = padL + 8, ly = padT + 8;
    const legends = [
      { col: C.cyan,  label: 'Rx Concentration (CSK)' },
      { col: C.red,   label: 'Ideal Tx Symbol'         },
      { col: C.amber, label: `Threshold (θ=${threshold})` },
    ];
    legends.forEach(({ col, label }, idx) => {
      ctx.fillStyle = col;
      ctx.fillRect(lx, ly + idx * 16, 18, 3);
      ctx.fillStyle = C.textSec;
      ctx.font      = '10px Inter, sans-serif';
      ctx.fillText(label, lx + 24, ly + idx * 16 + 5);
    });
  }, [sim, threshold]);

  // ─────────────────────────────────────────────────────────────────────
  //  ANIMATION LOOP
  // ─────────────────────────────────────────────────────────────────────
  useEffect(() => {
    let last = performance.now();

    const loop = (now: number) => {
      const dt = now - last;
      last = now;

      if (!pausedRef.current) {
        const steps = speedRef.current;
        for (let s = 0; s < steps; s++) sim.step();
      }

      drawChannel();
      drawSignal();

      // Update live stats
      const st = sim.stateRef.current;
      setLiveStats({
        rxConc:    st.rxCount,
        bit:       st.currentBit,
        detected:  st.rxCount >= threshold ? '1' : '0',
        ber:       st.ber.toFixed(3),
        frame:     st.frame,
        particles: st.particles.length,
      });

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [sim, drawChannel, drawSignal, threshold]);

  // Resize canvases on mount — uses a ResizeObserver so it's always accurate
  useEffect(() => {
    const resizeCanvas = (canvas: HTMLCanvasElement) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr  = window.devicePixelRatio || 1;
      const rect = parent.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width  = Math.round(rect.width  * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width  = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const resize = () => {
      if (channelRef.current) resizeCanvas(channelRef.current);
      if (signalRef.current)  resizeCanvas(signalRef.current);
    };

    // Use ResizeObserver for accurate parent-size tracking
    const ro = new ResizeObserver(resize);
    if (channelRef.current?.parentElement) ro.observe(channelRef.current.parentElement);
    if (signalRef.current?.parentElement)  ro.observe(signalRef.current.parentElement);

    resize();
    return () => ro.disconnect();
  }, []);

  // ── Update engine params when sliders change ────────────────────────
  useEffect(() => { sim.setParams({ nMolecules, diffCoeff, drift, threshold }); },
    [sim, nMolecules, diffCoeff, drift, threshold]);

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-grid" style={{ background: 'var(--bg-primary)' }}>
      {/* ── Header ───────────────────────────────────────────────────── */}
      <header ref={headerRef} className="border-b flex-shrink-0" style={{ borderColor: 'var(--border-subtle)', background: 'rgba(10,14,26,0.95)', backdropFilter: 'blur(20px)' }}>
        <div className="w-full px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4f8eff, #00d4ff)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <circle cx="4" cy="4" r="2"/>
                <circle cx="20" cy="4" r="2"/>
                <circle cx="4" cy="20" r="2"/>
                <circle cx="20" cy="20" r="2"/>
                <line x1="12" y1="9" x2="12" y2="2"/>
                <line x1="15" y1="12" x2="21" y2="12"/>
                <line x1="12" y1="15" x2="12" y2="22"/>
                <line x1="9" y1="12" x2="3" y2="12"/>
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold glow-text" style={{ color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
                MC-CSK <span style={{ color: 'var(--accent-cyan)' }}>Simulator</span>
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Molecular Communication · Concentration Shift Keying</p>
            </div>
          </div>

          {/* Live stats strip */}
          <div className="hidden md:flex items-center gap-3">
            <StatBadge label="RX Conc." value={String(liveStats.rxConc)} colour="cyan" />
            <StatBadge label="Detected" value={liveStats.detected} colour={liveStats.detected === '1' ? 'green' : 'muted'} />
            <StatBadge label="BER" value={liveStats.ber} colour="amber" />
            <StatBadge label="Particles" value={String(liveStats.particles)} colour="blue" />
            <StatBadge label="Frame" value={String(liveStats.frame)} colour="muted" />
          </div>

          <div className="flex items-center gap-2">
            <button
              className="btn-secondary px-4 py-2 text-sm font-medium rounded-lg"
              onClick={() => setPaused(p => !p)}
            >
              {paused ? '▶ Resume' : '⏸ Pause'}
            </button>
            <button
              className="btn-primary px-4 py-2 text-sm font-medium rounded-lg"
              onClick={() => sim.reset()}
            >
              ↺ Reset
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ────────────────────────────────────────────── */}
      <main className="flex-1 min-h-0 px-3 pb-3 pt-2">
        <div className="flex gap-3 h-full">

          {/* ── Left: Canvas panels ──────────────────────────────────── */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">

            {/* Channel canvas */}
            <div className="flex-[1.4] rounded-xl overflow-hidden glass-card canvas-glow" style={{ border: '1px solid var(--border-subtle)', minHeight: 0 }}>
              <div className="px-4 py-2 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent-cyan)', boxShadow: '0 0 6px var(--accent-cyan)' }}/>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Physical Channel</span>
                  <span className="badge badge-blue">2D Brownian + Drift</span>
                </div>
                <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>
                  <span>D={diffCoeff.toFixed(2)}</span>
                  <span>v={drift.toFixed(2)}</span>
                  <span>N={nMolecules}</span>
                </div>
              </div>
              <div style={{ width: '100%', height: 'calc(100% - 41px)', position: 'relative' }}>
                <canvas ref={channelRef} style={{ display: 'block', width: '100%', height: '100%' }} />
              </div>
            </div>

            {/* Signal canvas */}
            <div className="flex-1 rounded-xl overflow-hidden glass-card canvas-glow" style={{ border: '1px solid var(--border-subtle)', minHeight: 0 }}>
              <div className="px-4 py-2 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent-green)', boxShadow: '0 0 6px var(--accent-green)' }}/>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Receiver Output</span>
                  <span className="badge badge-green">CSK Waveform</span>
                </div>
                <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span style={{ color: 'var(--accent-cyan)' }}>── Rx Conc.</span>
                  <span style={{ color: 'var(--accent-red, #ff4f6e)' }}>┄┄ Ideal</span>
                  <span style={{ color: 'var(--accent-amber)' }}>- - θ</span>
                </div>
              </div>
              <div style={{ width: '100%', height: 'calc(100% - 41px)', position: 'relative' }}>
                <canvas ref={signalRef} style={{ display: 'block', width: '100%', height: '100%' }} />
              </div>
            </div>
          </div>

          {/* ── Right: Control panel ─────────────────────────────────── */}
          <aside className="w-68 flex-shrink-0 flex flex-col gap-2 overflow-y-auto" style={{ scrollbarWidth: 'thin', width: '268px' }}>

            {/* Parameter controls */}
            <div className="glass-card rounded-xl p-4" style={{ border: '1px solid var(--border-subtle)' }}>
              <h2 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-blue)' }}>
                  <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
                </svg>
                Channel Parameters
              </h2>

              <SliderControl
                label="Molecules / '1' Bit"
                value={nMolecules}
                min={30} max={500} step={10}
                colour="cyan"
                unit=""
                onChange={setNMolecules}
                description="Number of molecules released per '1' symbol"
              />

              <SliderControl
                label="Diffusion Coefficient"
                value={diffCoeff}
                min={0.1} max={3.0} step={0.05}
                colour="purple"
                unit=""
                onChange={setDiffCoeff}
                description="Controls random spread (ISI intensity)"
              />

              <SliderControl
                label="Drift Velocity"
                value={drift}
                min={0.1} max={4.0} step={0.05}
                colour="blue"
                unit=""
                onChange={setDrift}
                description="Fluid flow speed towards receiver"
              />

              <SliderControl
                label="Detection Threshold (θ)"
                value={threshold}
                min={2} max={80} step={1}
                colour="amber"
                unit=""
                onChange={setThreshold}
                description="Min. concentration to decode '1'"
              />
            </div>

            {/* Simulation speed */}
            <div className="glass-card rounded-xl p-4" style={{ border: '1px solid var(--border-subtle)' }}>
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-green)' }}>
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
                Simulation Speed
              </h2>
              <div className="flex gap-2">
                {[1, 2, 4].map(s => (
                  <button
                    key={s}
                    onClick={() => setSpeed(s)}
                    className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
                    style={{
                      background:   speed === s ? 'linear-gradient(135deg,#4f8eff,#00d4ff)' : 'var(--bg-panel)',
                      color:        speed === s ? '#fff' : 'var(--text-secondary)',
                      border:       `1px solid ${speed === s ? 'transparent' : 'var(--border-subtle)'}`,
                      boxShadow:    speed === s ? '0 4px 15px rgba(79,142,255,0.3)' : 'none',
                    }}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>

            {/* ISI explainer */}
            <div className="glass-card rounded-xl p-4" style={{ border: '1px solid rgba(168,85,247,0.25)', background: 'rgba(168,85,247,0.05)' }}>
              <h2 className="text-sm font-semibold mb-2 flex items-center gap-2" style={{ color: '#a855f7' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                ISI Effect
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--accent-purple)' }}>Inter-Symbol Interference</strong> occurs when
                slow-diffusing molecules from a previous <code style={{ color: 'var(--accent-cyan)', fontSize: '11px' }}>1</code> bit 
                linger in the receiver during a <code style={{ color: 'var(--text-muted)', fontSize: '11px' }}>0</code> slot —
                corrupting detection. <em>Increase D</em> or <em>reduce velocity</em> to amplify ISI.
              </p>
            </div>

            {/* Physics legend */}
            <div className="glass-card rounded-xl p-4" style={{ border: '1px solid var(--border-subtle)' }}>
              <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Physics Legend</h2>
              <div className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {[
                  { col: 'var(--accent-cyan)',   label: 'TX Node',            desc: 'Emitter (x=0)' },
                  { col: 'var(--accent-green)',   label: 'RX Zone',            desc: 'Absorbing receiver' },
                  { col: '#4f8eff',               label: 'Young molecules',    desc: 'Freshly emitted' },
                  { col: '#a855f7',               label: 'Aged molecules',     desc: 'Spread by diffusion' },
                  { col: 'var(--accent-amber)',   label: 'Threshold line',     desc: `θ = ${threshold} molecules` },
                ].map(({ col, label, desc }) => (
                  <div key={label} className="flex items-center gap-3">
                    <span className="legend-dot flex-shrink-0" style={{ background: col, boxShadow: `0 0 5px ${col}` }} />
                    <div>
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{label}</span>
                      <span className="ml-2" style={{ color: 'var(--text-muted)' }}>— {desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Equations */}
            <div className="glass-card rounded-xl p-4 text-xs" style={{ border: '1px solid var(--border-subtle)', fontFamily: 'JetBrains Mono, monospace' }}>
              <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: 'Inter' }}>Governing Equations</h2>
              <div className="space-y-2" style={{ color: 'var(--text-secondary)' }}>
                <div><span style={{ color: 'var(--accent-cyan)' }}>Δx</span> = v·Δt + √(2D·Δt)·ξₓ</div>
                <div><span style={{ color: 'var(--accent-purple)' }}>Δy</span> = √(2D·Δt)·ξᵧ</div>
                <div className="pt-1" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--accent-green)' }}>C(t)</span> = #{'{'}molecules in RX{'}'}
                </div>
                <div>
                  <span style={{ color: 'var(--accent-amber)' }}>y'</span> = 1 if C(t) ≥ θ, else 0
                </div>
              </div>
            </div>

            {/* Mobile live stats */}
            <div className="md:hidden glass-card rounded-xl p-4" style={{ border: '1px solid var(--border-subtle)' }}>
              <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Live Stats</h2>
              <div className="grid grid-cols-2 gap-2">
                <StatBadge label="RX Conc." value={String(liveStats.rxConc)} colour="cyan" full />
                <StatBadge label="Detected" value={liveStats.detected} colour={liveStats.detected === '1' ? 'green' : 'muted'} full />
                <StatBadge label="BER" value={liveStats.ber} colour="amber" full />
                <StatBadge label="Particles" value={String(liveStats.particles)} colour="blue" full />
              </div>
            </div>

          </aside>
        </div>
      </main>
    </div>
  );
}
