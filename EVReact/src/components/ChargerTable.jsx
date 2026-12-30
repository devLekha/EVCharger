import { useState } from "react";

export default function ChargerTable({ chargers, onSelectCharger }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const getStatus = (charger) => {
    if (charger.status === "Offline") {
      return "Offline";
    }

    return charger.connectors?.[0]?.status || "Unknown";
  };

  const filteredChargers = chargers.filter((charger) => {
    const status = getStatus(charger);

    const matchesSearch = charger.chargerId
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || status === filter;

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="table-container">
      <h2>Charger Monitoring</h2>

      <div className="filters">
        <input
          type="text"
          placeholder="Search Charger ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Charging">Charging</option>
          <option value="Faulted">Faulted</option>
          <option value="Offline">Offline</option>
          <option value="Unknown">Unknown</option>
        </select>
      </div>

      <table>
        <thead>
          
          <tr>
            
            <th>Charger ID</th>
            <th>Status</th>
            <th>Error Code</th>
            <th>Last Seen</th>
            <th>Actions</th>
   
          </tr>
        </thead>

        <tbody>
          {filteredChargers.map((charger) => {
            const connector = charger.connectors?.[0];

            const status = getStatus(charger);

            return (
              <tr key={charger.chargerId}>
                <td>{charger.chargerId}</td>

                <td>
                  <span className={`status ${status.toLowerCase()}`}>
                    {status}
                  </span>
                </td>

                <td>{connector?.errorCode || "NoError"}</td>

                <td>
                  {charger.lastSeen
                    ? new Date(charger.lastSeen).toLocaleString()
                    : "N/A"}
                </td>
                         <td>
  <button
    type="button"
    onClick={() => onSelectCharger(charger.chargerId)}
  >
    View Details
  </button>
</td>
              </tr>
            );
          })}

          {filteredChargers.length === 0 && (
            <tr>
              <td colSpan="4">No chargers found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}