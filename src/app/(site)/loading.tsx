/** Squelette affiché instantanément pendant le chargement d'une page. */
export default function Loading() {
  return (
    <div className="container" aria-busy="true" aria-label="Chargement">
      <div className="skeleton" style={{ height: 34, width: "40%", marginTop: 24, borderRadius: 10 }} />
      <div className="wall skel-wall" style={{ marginTop: 20 }}>
        {Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton skel-tile" data-i={i % 3} />)}
      </div>
    </div>
  );
}
