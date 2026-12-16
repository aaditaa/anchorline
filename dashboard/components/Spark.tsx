export default function Spark({ values, width = 90, height = 22, stroke = "var(--accent)", fill = false }: { values: number[]; width?: number; height?: number; stroke?: string; fill?: boolean }) {
  if (values.length < 2) return <span className="subtle">no history</span>;
  const min = Math.min(...values), max = Math.max(...values), span = max - min;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (width - 2) + 1},${span ? height - 2 - ((v - min) / span) * (height - 4) : height / 2}`).join(" ");
  return (
    <svg width={width} height={height} role="img" aria-label="trend" style={{ flex: "none" }}>
      {fill && <polygon points={`1,${height} ${pts} ${width - 1},${height}`} fill={stroke} opacity={0.22} />}
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth={1.6} />
    </svg>
  );
}
