import { useRef, useCallback } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
//  Types
// ─────────────────────────────────────────────────────────────────────────────
interface Particle {
  x:   number;
  y:   number;
  age: number;
}

interface RxSample {
  conc:    number;
  idealBit: number;
}

interface SimParams {
  nMolecules: number;
  diffCoeff:  number;
  drift:      number;
  threshold:  number;
}

export interface SimState {
  particles:     Particle[];
  rxHistory:     RxSample[];
  rxCount:       number;
  currentBit:    number;
  txActive:      boolean;
  symbolIndex:   number;
  slotTimer:     number;
  slotDuration:  number;
  sequence:      number[];
  channelLength: number;
  channelWidth:  number;
  rxPosition:    number;
  rxRadius:      number;
  frame:         number;
  concScale:     number;
  ber:           number;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Constants
// ─────────────────────────────────────────────────────────────────────────────
const SEQUENCE       = [1, 0, 1, 1, 0, 0, 1, 0];
const SLOT_DURATION  = 60;      // frames per symbol
const CHANNEL_LEN    = 400;     // arbitrary spatial units
const CHANNEL_WIDTH  = 160;
const RX_POSITION    = 340;     // x of receiver centre
const RX_HALF_W      = 18;      // receiver half-width
const RX_HALF_H      = 50;      // receiver half-height
const DT             = 0.5;     // time step
const SCALE          = 0.4;     // spatial → canvas mapping constant
const MAX_HISTORY    = 2000;
const PRUNE_X_MAX    = CHANNEL_LEN + 80;
const PRUNE_X_MIN    = -40;

// Gaussian random via Box-Muller
function randn(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// ─────────────────────────────────────────────────────────────────────────────
//  Hook
// ─────────────────────────────────────────────────────────────────────────────
export function useSimEngine(initialParams: SimParams) {
  const paramsRef = useRef<SimParams>(initialParams);

  const buildState = (): SimState => ({
    particles:     [],
    rxHistory:     [],
    rxCount:       0,
    currentBit:    SEQUENCE[0],
    txActive:      false,
    symbolIndex:   0,
    slotTimer:     0,
    slotDuration:  SLOT_DURATION,
    sequence:      SEQUENCE,
    channelLength: CHANNEL_LEN,
    channelWidth:  CHANNEL_WIDTH,
    rxPosition:    RX_POSITION,
    rxRadius:      RX_HALF_W,
    frame:         0,
    concScale:     paramsRef.current.nMolecules,
    ber:           0,
  });

  const stateRef = useRef<SimState>(buildState());

  // BER tracking
  const berRef = useRef({ errors: 0, total: 0 });

  const step = useCallback(() => {
    const st     = stateRef.current;
    const params = paramsRef.current;
    const { diffCoeff, drift, nMolecules } = params;

    st.frame++;

    // ── Symbol timing ───────────────────────────────────────────────────
    st.slotTimer++;
    if (st.slotTimer >= SLOT_DURATION) {
      st.slotTimer    = 0;
      st.symbolIndex  = (st.symbolIndex + 1) % SEQUENCE.length;
      st.currentBit   = SEQUENCE[st.symbolIndex];
      st.txActive     = false;
    }

    // ── TX: emit burst at slot start ────────────────────────────────────
    if (st.slotTimer === 0 || (st.slotTimer === 1 && !st.txActive)) {
      if (st.currentBit === 1) {
        st.txActive = true;
        const spread = 6; // initial spatial jitter at TX
        for (let i = 0; i < nMolecules; i++) {
          st.particles.push({
            x:   randn() * spread,
            y:   randn() * spread,
            age: 0,
          });
        }
      }
    }

    // ── Particle dynamics ───────────────────────────────────────────────
    const sqrtFactor = Math.sqrt(2 * diffCoeff * DT);
    const prunedParticles: Particle[] = [];

    for (const p of st.particles) {
      p.x   += drift * DT * SCALE + sqrtFactor * randn();
      p.y   += sqrtFactor * randn();
      p.age += 1;

      // Soft channel wall bounce (y-axis)
      const maxY = CHANNEL_WIDTH * 0.45;
      if (p.y >  maxY) p.y =  maxY - Math.abs(randn());
      if (p.y < -maxY) p.y = -maxY + Math.abs(randn());

      // Prune out-of-bounds
      if (p.x < PRUNE_X_MIN || p.x > PRUNE_X_MAX) continue;

      prunedParticles.push(p);
    }
    st.particles = prunedParticles;

    // ── RX: count particles in receptor zone ────────────────────────────
    let rxCount = 0;
    for (const p of st.particles) {
      if (
        p.x >= RX_POSITION - RX_HALF_W &&
        p.x <= RX_POSITION + RX_HALF_W &&
        Math.abs(p.y) <= RX_HALF_H
      ) rxCount++;
    }
    st.rxCount  = rxCount;
    st.concScale = Math.max(st.concScale * 0.999, nMolecules * 1.1, rxCount * 1.15);

    // ── Detection & BER ─────────────────────────────────────────────────
    if (st.slotTimer === Math.floor(SLOT_DURATION * 0.75)) {
      // Sample at 75% of slot for stable reading
      const detected = rxCount >= params.threshold ? 1 : 0;
      berRef.current.total++;
      if (detected !== st.currentBit) berRef.current.errors++;
      st.ber = berRef.current.total > 0
        ? berRef.current.errors / berRef.current.total
        : 0;
    }

    // ── Record history ──────────────────────────────────────────────────
    st.rxHistory.push({ conc: rxCount, idealBit: st.currentBit });
    if (st.rxHistory.length > MAX_HISTORY) st.rxHistory.shift();
  }, []);

  const reset = useCallback(() => {
    berRef.current = { errors: 0, total: 0 };
    stateRef.current = buildState();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setParams = useCallback((p: SimParams) => {
    paramsRef.current = p;
  }, []);

  return { stateRef, step, reset, setParams };
}
