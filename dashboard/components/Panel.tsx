export default function Panel({ id, title, source, error, children, className = "" }: { id?: string; title: string; source: string; error?: string | null; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`panel ${className}`}>
      <h2><span>{title}</span><span className="src" title={source}>source ⓘ</span></h2>
      {error ? <div className="err">This panel could not load: {error}</div> : children}
    </section>
  );
}
