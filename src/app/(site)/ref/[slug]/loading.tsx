/** Squelette de fiche : la scène et le titre, le temps que la fiche arrive. */
export default function Loading() {
  return (
    <div className="container" aria-busy="true" aria-label="Chargement de la fiche">
      <div className="ref-layout">
        <div className="skeleton skel-stage" />
        <div style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <div className="skeleton" style={{ height: 14, width: "45%", borderRadius: 6 }} />
          <div className="skeleton" style={{ height: 40, width: "80%", borderRadius: 10 }} />
          <div className="skeleton" style={{ height: 18, width: "95%", borderRadius: 6 }} />
          <div className="skeleton" style={{ height: 18, width: "70%", borderRadius: 6 }} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            {[110, 130, 90, 120].map((w) => <div key={w} className="skeleton" style={{ height: 44, width: w, borderRadius: 999 }} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
