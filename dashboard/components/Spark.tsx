export default function Spark({ values, width = 90, height = 22, stroke = "var(--accent)" }: { values: number[]; width?: number; height?: number; stroke?: string }) {
  if (values.length < 2) return <span className="subtle">no history</span>;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (width - 2) + 1},${height - 2 - ((v - min) / span) * (height - 4)}`).join(" ");
  return <svg width={width} height={height} role="img" aria-label="trend"><polyline points={pts} fill="none" stroke={stroke} strokeWidth={1.6} /></svg>;
}
