/** Biểu trưng: một điểm trung tâm nối với các thành viên xung quanh — sự liên kết trong Khoa. */
const HUB = 32;
const NODES: [number, number][] = [[20, 22], [75, 18], [125, 21], [170, 17], [215, 23], [265, 19], [315, 22]];
const RING = 3.2;
const spokes = NODES.map(([deg, d]) => {
  const r = (deg * Math.PI) / 180;
  const ux = Math.cos(r), uy = -Math.sin(r);
  const f = (v: number) => Math.round(v * 10) / 10;
  return { x1: f(HUB + ux * 7), y1: f(HUB + uy * 7), x2: f(HUB + ux * (d - RING)), y2: f(HUB + uy * (d - RING)), cx: f(HUB + ux * d), cy: f(HUB + uy * d) };
});

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="logo" aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" width={size * 0.9} height={size * 0.9} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
        {spokes.map((s, i) => <g key={i}><line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} /><circle cx={s.cx} cy={s.cy} r={RING} /></g>)}
        <circle cx={HUB} cy={HUB} r="6.5" fill="#fff" stroke="none" />
        <path d="M32 28.2l1.3 2.5 2.5 1.3-2.5 1.3L32 35.8l-1.3-2.5-2.5-1.3 2.5-1.3z" fill="currentColor" stroke="none" style={{ color: 'var(--p-2)' }} />
      </svg>
    </span>
  );
}
