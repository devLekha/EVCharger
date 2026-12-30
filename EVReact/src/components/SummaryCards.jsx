export default function SummaryCards({ chargers }) {
  const getStatus = (charger) => {
    if (charger.status === "Offline") {
      return "Offline";
    }

    return charger.connectors?.[0]?.status || "Unknown";
  };

  const counts = {
    total: chargers.length,
    available: 0,
    charging: 0,
    faulted: 0,
    offline: 0
  };

  chargers.forEach((charger) => {
    const status = getStatus(charger);

    if (status === "Available") counts.available++;
    if (status === "Charging") counts.charging++;
    if (status === "Faulted") counts.faulted++;
    if (status === "Offline") counts.offline++;
  });

  return (
    <div className="summary-grid">
      <div className="summary-card">
        <h3>Total Chargers</h3>
        <h2>{counts.total}</h2>
      </div>

      <div className="summary-card available">
        <h3>Available</h3>
        <h2>{counts.available}</h2>
      </div>

      <div className="summary-card charging">
        <h3>Charging</h3>
        <h2>{counts.charging}</h2>
      </div>

      <div className="summary-card faulted">
        <h3>Faulted</h3>
        <h2>{counts.faulted}</h2>
      </div>

      <div className="summary-card offline">
        <h3>Offline</h3>
        <h2>{counts.offline}</h2>
      </div>
    </div>
  );
}