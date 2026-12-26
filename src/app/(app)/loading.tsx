/** Shown instantly while the next screen loads, so a click never looks frozen. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="sk" style={{ height: 34, width: "40%", marginBottom: 12 }} />
      <div className="sk" style={{ height: 16, width: "25%", marginBottom: 24 }} />
      <div className="sk" style={{ height: 140, marginBottom: 16 }} />
      <div className="g3">
        <div className="sk" style={{ height: 110 }} />
        <div className="sk" style={{ height: 110 }} />
        <div className="sk" style={{ height: 110 }} />
      </div>
    </div>
  );
}
