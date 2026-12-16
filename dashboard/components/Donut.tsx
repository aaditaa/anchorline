export type Slice = { label: string; frac: number; color: string };
export default function Donut({ slices, center }: { slices: Slice[]; center: string }) {
  const R = 78, C = 2 * Math.PI * R;
  const shown = slices.filter((s) => s.frac > 0.0005);
  let at = 0;
  return (
    <>
      <div className="donut">
        <svg width={200} height={200} viewBox="0 0 200 200" role="img" aria-label={slices.map((s) => `${s.label} ${(s.frac * 100).toFixed(0)}%`).join(", ")}>
          <circle cx={100} cy={100} r={R} fill="none" stroke="var(--panel2)" strokeWidth={28} />
          {shown.map((s) => {
            const len = Math.max(0, s.frac * C - (shown.length > 1 ? 2 : 0)), off = -at * C; at += s.frac;
            return <circle key={s.label} cx={100} cy={100} r={R} fill="none" stroke={s.color} strokeWidth={28} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={off} transform="rotate(-90 100 100)"><title>{`${s.label}: ${(s.frac * 100).toFixed(1)}%`}</title></circle>;
          })}
          <text x={100} y={105} textAnchor="middle" fill="var(--fg)" fontSize={15} fontWeight={600}>{center}</text>
        </svg>
      </div>
      <div className="shares">{slices.map((s) => <div key={s.label}><div className="p">{(s.frac * 100).toFixed(0)}%</div><div className="subtle"><i style={{ display: "inline-block", width: 9, height: 9, borderRadius: "50%", background: s.color, marginRight: 6 }} />{s.label}</div></div>)}</div>
    </>
  );
}
