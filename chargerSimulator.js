import WebSocket from "ws";
import { randomUUID } from "node:crypto";

const CHARGER_ID = process.env.CHARGER_ID || "EV001";
const OCPP_URL =
  process.env.OCPP_URL || `ws://localhost:9000/${CHARGER_ID}`;

const ws = new WebSocket(OCPP_URL, ["ocpp1.6"]);

const pendingRequests = new Map();
let heartbeatTimer;

function sendOCPP(action, payload) {
  if (ws.readyState !== WebSocket.OPEN) {
    console.log("Charger is not connected");
    return;
  }

  const messageId = randomUUID();

  const message = [
    2,
    messageId,
    action,
    payload
  ];

  pendingRequests.set(messageId, action);

  ws.send(JSON.stringify(message));

  console.log(`Sent: ${action}`, payload);
}

function sendStatus(status, errorCode = "NoError") {
  sendOCPP("StatusNotification", {
    connectorId: 1,
    status,
    errorCode,
    timestamp: new Date().toISOString()
  });
}

function startHeartbeat(intervalSeconds = 60) {
  clearInterval(heartbeatTimer);

  heartbeatTimer = setInterval(() => {
    sendOCPP("Heartbeat", {});
  }, intervalSeconds * 1000);
}

ws.on("open", () => {
  console.log(`\nCharger ${CHARGER_ID} connected to OCPP server`);

  sendOCPP("BootNotification", {
    chargePointVendor: "Simulator",
    chargePointModel: "EV-SIM-01",
    firmwareVersion: "1.0.0"
  });
});

ws.on("message", (rawMessage) => {
  try {
    const message = JSON.parse(rawMessage.toString());

    const [messageType, messageId, payload] = message;

    if (messageType === 3) {
      const action = pendingRequests.get(messageId);

      pendingRequests.delete(messageId);

      console.log(`Response received for ${action}:`, payload);

      if (action === "BootNotification") {
        if (payload.status !== "Accepted") {
          console.error("Charger registration was not accepted");
          ws.close();
          return;
        }

        console.log("Charger successfully registered");

        startHeartbeat(payload.interval || 60);

        // Simulate charger status changes
        setTimeout(() => {
          sendStatus("Available");
        }, 2000);

        setTimeout(() => {
          sendStatus("Charging");
        }, 7000);

        setTimeout(() => {
          sendStatus("Faulted", "OverCurrentFailure");
        }, 12000);

        setTimeout(() => {
          sendStatus("Available");
        }, 17000);
      }
    }

    else if (messageType === 4) {
      const errorCode = message[2];
      const errorDescription = message[3];

      console.error("OCPP Error:", errorCode, errorDescription);

      pendingRequests.delete(messageId);
    }

  } catch (error) {
    console.error("Error processing server response:", error);
  }
});

ws.on("close", () => {
  console.log("Charger disconnected");
  clearInterval(heartbeatTimer);
});

ws.on("error", (error) => {
  console.error("WebSocket error:", error.message);
});

process.on("SIGINT", () => {
  console.log("\nStopping charger simulator...");

  clearInterval(heartbeatTimer);
  ws.close();

  setTimeout(() => process.exit(0), 500);
});