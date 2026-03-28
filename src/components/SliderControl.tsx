'use client';

import { useRef, useEffect } from 'react';

interface SliderControlProps {
  label:       string;
  value:       number;
  min:         number;
  max:         number;
  step:        number;
  colour:      'cyan' | 'blue' | 'purple' | 'green' | 'amber';
  unit:        string;
  onChange:    (v: number) => void;
  description: string;
}

const colourMap: Record<string, string> = {
  cyan:   '#00d4ff',
  blue:   '#4f8eff',
  purple: '#a855f7',
  green:  '#00e5a0',
  amber:  '#ffb938',
};

export default function SliderControl({
  label, value, min, max, step, colour, unit, onChange, description,
}: SliderControlProps) {
  const rangeRef  = useRef<HTMLInputElement>(null);
  const col       = colourMap[colour] || '#4f8eff';
  const pct       = ((value - min) / (max - min)) * 100;

  // Update CSS variable for track fill
  useEffect(() => {
    if (rangeRef.current) {
      rangeRef.current.style.setProperty('--progress', `${pct}%`);
    }
  }, [pct]);

  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </label>
        <span
          className="text-xs font-bold px-2 py-0.5 rounded"
          style={{
            color:      col,
            background: `${col}18`,
            border:     `1px solid ${col}30`,
            fontFamily: 'JetBrains Mono, monospace',
          }}
        >
          {value.toFixed(step < 1 ? 2 : 0)}{unit}
        </span>
      </div>

      <input
        ref={rangeRef}
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', accentColor: col }}
      />

      {/* Mini tick marks */}
      <div className="flex justify-between mt-0.5">
        <span className="text-[9px]" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{min}</span>
        <span className="text-[9px]" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{max}</span>
      </div>

      <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>{description}</p>
    </div>
  );
}
