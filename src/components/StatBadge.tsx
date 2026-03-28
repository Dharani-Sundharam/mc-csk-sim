'use client';

interface StatBadgeProps {
  label:  string;
  value:  string;
  colour: 'cyan' | 'green' | 'blue' | 'amber' | 'muted';
  full?:  boolean;
}

const colourMap: Record<string, { text: string; bg: string; border: string }> = {
  cyan:  { text: '#00d4ff', bg: 'rgba(0,212,255,0.1)',  border: 'rgba(0,212,255,0.25)' },
  green: { text: '#00e5a0', bg: 'rgba(0,229,160,0.1)',  border: 'rgba(0,229,160,0.25)' },
  blue:  { text: '#4f8eff', bg: 'rgba(79,142,255,0.1)', border: 'rgba(79,142,255,0.25)' },
  amber: { text: '#ffb938', bg: 'rgba(255,185,56,0.1)', border: 'rgba(255,185,56,0.25)' },
  muted: { text: '#8899cc', bg: 'rgba(136,153,204,0.08)', border: 'rgba(136,153,204,0.15)' },
};

export default function StatBadge({ label, value, colour, full }: StatBadgeProps) {
  const c = colourMap[colour] || colourMap.muted;

  if (full) {
    return (
      <div
        className="rounded-lg p-3"
        style={{ background: c.bg, border: `1px solid ${c.border}` }}
      >
        <div className="text-[10px] mb-1" style={{ color: 'var(--text-muted)' }}>{label}</div>
        <div
          className="text-sm font-bold"
          style={{ color: c.text, fontFamily: 'JetBrains Mono, monospace' }}
        >
          {value}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs"
      style={{ background: c.bg, border: `1px solid ${c.border}` }}
    >
      <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{label}</span>
      <span className="font-bold" style={{ color: c.text, fontFamily: 'JetBrains Mono, monospace' }}>{value}</span>
    </div>
  );
}
