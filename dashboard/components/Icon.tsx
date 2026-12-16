const P: Record<string, string> = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  trades: "M7 7h12l-3-3M17 17H5l3 3",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  source: "M4 19a1 1 0 1 0 0-.01M4 11a8 8 0 0 1 8 8M4 4a15 15 0 0 1 15 15",
  rules: "M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3",
  cost: "M3 7h18v12H3zM3 7l13-4v4M16 13h2",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  print: "M7 8V3h10v5M7 17H4v-7h16v7h-3M7 14h10v7H7z",
  theme: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z",
  check: "M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0M8.5 12l2.5 2.5 4.5-5",
  alert: "M12 3l10 18H2zM12 10v4M12 17.5h.01",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  export: "M12 3v12M7 10l5 5 5-5M4 20h16",
};
export default function Icon({ name }: { name: keyof typeof P | string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name] ?? P.grid} /></svg>;
}
