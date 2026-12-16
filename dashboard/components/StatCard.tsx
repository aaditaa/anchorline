import Spark from "./Spark";
export default function StatCard({ tone, title, noteTop, note, label, value, series, tip }: {
  tone: "purple" | "red" | "blue" | "orange"; title: string; noteTop: string; note: string; label: string; value: React.ReactNode; series?: number[]; tip?: string;
}) {
  return (
    <section className={`card ${tone}`} title={tip}>
      <div className="top"><span className="t">{title}</span><span className="r">{noteTop}<br />{note}</span></div>
      <div className="bot">
        <div><div className="k">{label}</div><div className="v">{value}</div></div>
        {series && series.length > 1 && <Spark values={series} width={90} height={32} stroke="#fff" fill />}
      </div>
    </section>
  );
}
