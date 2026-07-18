interface Point {
  x: string;
  y: number;
}

export function LineChart({ data, color = 'var(--c-primary-600)', height = 200, label }: { data: Point[]; color?: string; height?: number; label?: string }) {
  if (data.length === 0) return <div className="text-sm text-[var(--text-muted)] py-8 text-center">No data yet</div>;
  const w = 600;
  const h = height;
  const padding = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = w - padding.left - padding.right;
  const innerH = h - padding.top - padding.bottom;
  const ys = data.map((d) => d.y);
  const yMin = Math.min(...ys, 0);
  const yMax = Math.max(...ys, 1);
  const yRange = yMax - yMin || 1;
  const xStep = data.length > 1 ? innerW / (data.length - 1) : 0;

  const points = data.map((d, i) => {
    const x = padding.left + i * xStep;
    const y = padding.top + innerH - ((d.y - yMin) / yRange) * innerH;
    return { x, y, label: d.x, value: d.y };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${pathD} L ${points[points.length - 1].x} ${padding.top + innerH} L ${points[0].x} ${padding.top + innerH} Z`;

  const yTicks = 4;
  const ticks = Array.from({ length: yTicks + 1 }, (_, i) => yMin + (yRange * i) / yTicks);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id={`grad-${label ?? 'a'}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t, i) => {
        const y = padding.top + innerH - ((t - yMin) / yRange) * innerH;
        return (
          <g key={i}>
            <line x1={padding.left} y1={y} x2={w - padding.right} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
            <text x={padding.left - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-muted)">
              {Math.round(t)}
            </text>
          </g>
        );
      })}
      <path d={areaD} fill={`url(#grad-${label ?? 'a'})`} />
      <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3.5" fill={color} />
          {data.length <= 10 && (
            <text x={p.x} y={h - 8} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
              {p.label.length > 6 ? p.label.slice(5) : p.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function BarChart({ data, color = 'var(--c-secondary-500)', height = 200 }: { data: Point[]; color?: string; height?: number }) {
  if (data.length === 0) return <div className="text-sm text-[var(--text-muted)] py-8 text-center">No data yet</div>;
  const w = 600;
  const h = height;
  const padding = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = w - padding.left - padding.right;
  const innerH = h - padding.top - padding.bottom;
  const yMax = Math.max(...data.map((d) => d.y), 1);
  const barW = innerW / data.length - 6;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }}>
      {Array.from({ length: 5 }, (_, i) => {
        const y = padding.top + innerH - (innerH * i) / 4;
        return (
          <g key={i}>
            <line x1={padding.left} y1={y} x2={w - padding.right} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
            <text x={padding.left - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-muted)">
              {Math.round((yMax * i) / 4)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const barH = (d.y / yMax) * innerH;
        const x = padding.left + i * (innerW / data.length) + 3;
        const y = padding.top + innerH - barH;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={barH} rx="4" fill={color} opacity="0.85" />
            <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
              {d.x.length > 6 ? d.x.slice(5) : d.x}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function GaugeChart({ value, max = 100, label }: { value: number; max?: number; label?: string }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const angle = pct * 180;
  const r = 80;
  const cx = 100;
  const cy = 100;
  const radians = (angle - 180) * (Math.PI / 180);
  const x = cx + r * Math.cos(radians);
  const y = cy + r * Math.sin(radians);
  const largeArc = angle > 90 ? 1 : 0;

  const color = value >= 80 ? 'var(--c-success-500)' : value >= 50 ? 'var(--c-warning-500)' : 'var(--c-error-500)';

  return (
    <svg viewBox="0 0 200 120" className="w-full" style={{ height: 140 }}>
      <path d={`M 20 100 A 80 80 0 0 1 180 100`} fill="none" stroke="var(--border)" strokeWidth="14" strokeLinecap="round" />
      <path
        d={`M 20 100 A 80 80 0 ${largeArc} 1 ${x} ${y}`}
        fill="none"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="round"
        style={{ transition: 'all 0.6s ease' }}
      />
      <text x="100" y="80" textAnchor="middle" fontSize="32" fontWeight="700" fill={color}>
        {value}
      </text>
      <text x="100" y="100" textAnchor="middle" fontSize="11" fill="var(--text-muted)">
        {label ?? 'Health Score'}
      </text>
    </svg>
  );
}
