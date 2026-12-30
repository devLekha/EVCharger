import { WebSocketServer } from "ws";
import Charger from "./models/Charger.js";

export const startOCPPServer = (io) => {

  const wss = new WebSocketServer({
    port: Number(process.env.OCPP_PORT || 9000),
    handleProtocols: (protocols) =>
      protocols.has("ocpp1.6") ? "ocpp1.6" : false
  });

  wss.on("connection", (ws, request) => {

    const chargerId = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname.slice(1)
    );

    console.log(`Charger connected: ${chargerId}`);

    ws.on("message", async (message) => {

      let uniqueId;

      try {
        const data = JSON.parse(message.toString());

        const [messageType, id, action, payload] = data;

        if (messageType !== 2) return;

        uniqueId = id;

        let response = {};

        if (action === "BootNotification") {

          await Charger.findOneAndUpdate(
            { chargerId },
            {
              $set: {
                lastSeen: new Date(),
                status: "Unknown"
              }
            },
            { upsert: true }
          );

          response = {
            status: "Accepted",
            currentTime: new Date().toISOString(),
            interval: 60
          };
        }

        else if (action === "Heartbeat") {

          await Charger.updateOne(
            { chargerId },
            {
              $set: {
                lastSeen: new Date()
              }
            }
          );

          response = {
            currentTime: new Date().toISOString()
          };
        }

        else if (action === "StatusNotification") {

          const {
            connectorId,
            status,
            errorCode
          } = payload;

          const charger = await Charger.findOneAndUpdate(
            { chargerId },
            {
              $set: {
                lastSeen: new Date()
              }
            },
            { upsert: true, new: true }
          );

          const existingConnector = charger.connectors.find(
            c => c.connectorId === connectorId
          );

          if (existingConnector) {
            existingConnector.status = status;
            existingConnector.errorCode = errorCode;
            existingConnector.updatedAt = new Date();
          } else {
            charger.connectors.push({
              connectorId,
              status,
              errorCode,
              updatedAt: new Date()
            });
          }

          await charger.save();

          io.emit("chargerStatusChanged", {
            chargerId,
            connectorId,
            status,
            errorCode
          });

          console.log(
            `Charger ${chargerId}, Connector ${connectorId}: ${status}`
          );
        }

        else {
          ws.send(JSON.stringify([
            4,
            id,
            "NotImplemented",
            `Unsupported OCPP action: ${action}`,
            {}
          ]));
          return;
        }

        ws.send(JSON.stringify([3, id, response]));

      } catch (error) {
        console.error("OCPP message error:", error);

        if (uniqueId !== undefined) {
          ws.send(JSON.stringify([
            4,
            uniqueId,
            "InternalError",
            "Unable to process request",
            {}
          ]));
        }
      }
    });

    ws.on("close", async () => {
      console.log(`Charger disconnected: ${chargerId}`);

      try {
    await Charger.updateOne(
      { chargerId },
      {
        $set: {
          status: "Offline"
        }
      }
    );

      io.emit("chargerDisconnected", {
        chargerId
      });

        } catch (error) {
    console.error("Disconnect update failed:", error);
  }
    });

  });

  console.log("OCPP Server running");
};