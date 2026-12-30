import { useEffect, useState } from "react";

import { api, socket } from "./services/api";
import ChargerDetails from "./components/ChargerDetails";
import SummaryCards from "./components/SummaryCards";
import ChargerTable from "./components/ChargerTable";

import "./App.css";

export default function App() {
  const [chargers, setChargers] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedChargerId, setSelectedChargerId] = useState(null);
  useEffect(() => {
    let active = true;

    const fetchChargers = async () => {
      try {
        const response = await api.get("/api/chargers");

        if (active) {
          setChargers(response.data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError("Unable to load charger data");
          console.error(err);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const handleStatusChange = (event) => {
      setChargers((previous) =>
        previous.map((charger) => {
          if (charger.chargerId !== event.chargerId) {
            return charger;
          }

          const connectors = [...(charger.connectors || [])];

          const index = connectors.findIndex(
            (connector) =>
              connector.connectorId === event.connectorId
          );

          const updatedConnector = {
            connectorId: event.connectorId,
            status: event.status,
            errorCode: event.errorCode,
            updatedAt: new Date().toISOString()
          };

          if (index >= 0) {
            connectors[index] = updatedConnector;
          } else {
            connectors.push(updatedConnector);
          }

          return {
            ...charger,
            status: "Online",
            connectors,
            lastSeen: new Date().toISOString()
          };
        })
      );
    };

    const handleDisconnect = (event) => {
      setChargers((previous) =>
        previous.map((charger) =>
          charger.chargerId === event.chargerId
            ? { ...charger, status: "Offline" }
            : charger
        )
      );
    };

    const handleConnect = () => {
      setConnected(true);
      fetchChargers();
    };

    const handleSocketDisconnect = () => {
      setConnected(false);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleSocketDisconnect);
    socket.on("chargerStatusChanged", handleStatusChange);
    socket.on("chargerDisconnected", handleDisconnect);

    socket.connect();

    fetchChargers();

    return () => {
      active = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleSocketDisconnect);
      socket.off("chargerStatusChanged", handleStatusChange);
      socket.off("chargerDisconnected", handleDisconnect);

      socket.disconnect();
    };
  }, []);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>EV Charger Monitoring Dashboard</h1>
          <p>Real-time OCPP Charger Status Monitoring</p>
        </div>

        <span className={connected ? "live" : "disconnected"}>
          {connected ? "● Live" : "● Disconnected"}
        </span>
      </header>

      {error && <p className="error-message">{error}</p>}

      {loading ? (
        <p>Loading chargers...</p>
      ) : (
        <>
          <SummaryCards chargers={chargers} />
         <ChargerTable
  chargers={chargers}
  onSelectCharger={setSelectedChargerId}
/>

{selectedChargerId && (
  <ChargerDetails
    chargerId={selectedChargerId}
    onClose={() => setSelectedChargerId(null)}
  />
)}
        </>
      )}
    </div>
  );
}