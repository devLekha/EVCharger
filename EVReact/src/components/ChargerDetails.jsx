import { useEffect, useState } from "react";
import { getChargerById, socket } from "../services/api";

export default function ChargerDetails({ chargerId, onClose }) {
  const [charger, setCharger] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchCharger = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getChargerById(chargerId);

        if (active) {
          setCharger(data);
        }
      } catch (err) {
        if (active) {
          setError("Unable to fetch charger details");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const handleStatusChange = (event) => {
      if (event.chargerId === chargerId) {
        fetchCharger();
      }
    };

    const handleDisconnect = (event) => {
      if (event.chargerId === chargerId) {
        fetchCharger();
      }
    };

    fetchCharger();

    socket.on("chargerStatusChanged", handleStatusChange);
    socket.on("chargerDisconnected", handleDisconnect);

    return () => {
      active = false;

      socket.off("chargerStatusChanged", handleStatusChange);
      socket.off("chargerDisconnected", handleDisconnect);
    };
  }, [chargerId]);

  if (!chargerId) return null;

  return (
    <div className="details-panel">
      <div className="details-header">
        <h2>Charger Details</h2>

        <button onClick={onClose}>Close</button>
      </div>

      {loading && <p>Loading charger details...</p>}

      {error && <p className="error-message">{error}</p>}

      {!loading && charger && (
        <>
          <p><strong>Charger ID:</strong> {charger.chargerId}</p>

          <p>
            <strong>Connection:</strong>{" "}
            {charger.status === "Offline" ? "Offline" : "Online / Unknown"}
          </p>

          <p>
            <strong>Last Seen:</strong>{" "}
            {charger.lastSeen
              ? new Date(charger.lastSeen).toLocaleString()
              : "N/A"}
          </p>

          <h3>Connectors</h3>

          {charger.connectors?.map((connector) => (
            <div
              key={connector.connectorId}
              className="connector-card"
            >
              <p>
                <strong>Connector:</strong> {connector.connectorId}
              </p>

              <p>
                <strong>Status:</strong> {connector.status}
              </p>

              <p>
                <strong>Error:</strong> {connector.errorCode || "NoError"}
              </p>

              <p>
                <strong>Updated:</strong>{" "}
                {connector.updatedAt
                  ? new Date(connector.updatedAt).toLocaleString()
                  : "N/A"}
              </p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}