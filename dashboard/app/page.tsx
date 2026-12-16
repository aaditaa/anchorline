import Link from "next/link";
export const dynamic = "force-dynamic";
export default function Home() {
  const roles = [
    { href: "/desk", t: "Desk", d: "Karthik · full detail: every trade's evidence, rules, sources, cost, operations." },
    { href: "/overview", t: "Overview", d: "Mr Anand · one screen: where we stand, in plain numbers." },
  ];
  return (
    <main className="wrap" style={{ maxWidth: 760, paddingTop: 60 }}>
      <div className="brand" style={{ fontSize: 22 }}>ANCHORLINE CAPITAL</div>
      <p className="subtle">5-day pilot · $100,000 paper account · prices are real, the money is not.</p>
      <div className="grid" style={{ marginTop: 24 }}>
        {roles.map((r) => (<Link key={r.href} href={r.href} className="panel" style={{ color: "inherit" }}><div style={{ fontSize: 18, fontWeight: 600 }}>{r.t}</div><div className="subtle">{r.d}</div></Link>))}
        <div className="panel"><div style={{ fontSize: 18, fontWeight: 600 }}>Family view</div><div className="subtle">Each family has a private link of the form /family/&lt;token&gt;, sent by the office.</div></div>
      </div>
      <p className="subtle" style={{ marginTop: 20 }}>Press Ctrl/⌘-K to jump anywhere.</p>
    </main>
  );
}
