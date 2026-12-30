import WebSocket from "ws";
import { randomUUID } from "node:crypto";

const TOTAL_CHARGERS = 10;
const OCPP_SERVER = process.env.OCPP_URL || "ws://localhost:9000";

const chargers = [];

function createCharger(chargerId, index) {
  const ws = new WebSocket(
    `${OCPP_SERVER}/${chargerId}`,
    ["ocpp1.6"]
  );

  const pendingRequests = new Map();
  const timers = new Set();

  let heartbeatTimer = null;
  let registered = false;

  function schedule(callback, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, delay);

    timers.add(timer);
  }

  function sendOCPP(action, payload) {
    if (ws.readyState !== WebSocket.OPEN) return;

    const messageId = randomUUID();

    pendingRequests.set(messageId, action);

    ws.send(JSON.stringify([
      2,
      messageId,
      action,
      payload
    ]));

    console.log(`[${chargerId}] Sent: ${action}`);
  }

  function sendStatus(status, errorCode = "NoError") {
    sendOCPP("StatusNotification", {
      connectorId: 1,
      status,
      errorCode,
      timestamp: new Date().toISOString()
    });

    console.log(`[${chargerId}] Status: ${status}`);
  }

  function startHeartbeat(intervalSeconds = 60) {
    clearInterval(heartbeatTimer);

    heartbeatTimer = setInterval(() => {
      sendOCPP("Heartbeat", {});
    }, intervalSeconds * 1000);
  }

  ws.on("open", () => {
    console.log(`[${chargerId}] Connected`);

    sendOCPP("BootNotification", {
      chargePointVendor: "Simulator",
      chargePointModel: "EV-SIM-10",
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

        if (action === "BootNotification") {
          if (payload.status !== "Accepted") {
            console.error(`[${chargerId}] Registration rejected`);
            ws.close();
            return;
          }

          registered = true;

          console.log(`[${chargerId}] Registered successfully`);

          startHeartbeat(payload.interval || 60);

          // Give each charger a different starting state
          const initialStates = [
            "Available",
            "Available",
            "Charging",
            "Available",
            "Faulted",
            "Charging",
            "Available",
            "Faulted",
            "Charging",
            "Available"
          ];

          const initialStatus = initialStates[index];

          schedule(() => {
            sendStatus(
              initialStatus,
              initialStatus === "Faulted"
                ? "OverCurrentFailure"
                : "NoError"
            );
          }, 1000);

          // Simulate a state change after 10 seconds
          schedule(() => {
            if (initialStatus === "Available") {
              sendStatus("Charging");
            } else if (initialStatus === "Charging") {
              sendStatus("Available");
            } else {
              sendStatus("Available");
            }
          }, 10000);

          // Simulate a fault after 20 seconds
          schedule(() => {
            sendStatus("Faulted", "OverCurrentFailure");
          }, 20000);

          // Recover after 30 seconds
          schedule(() => {
            sendStatus("Available");
          }, 30000);
        }
      }

      else if (messageType === 4) {
        console.error(
          `[${chargerId}] OCPP Error:`,
          message[2],
          message[3]
        );

        pendingRequests.delete(messageId);
      }

    } catch (error) {
      console.error(
        `[${chargerId}] Error:`,
        error.message
      );
    }
  });

  ws.on("error", (error) => {
    console.error(
      `[${chargerId}] Connection error:`,
      error.message
    );
  });

  ws.on("close", () => {
    console.log(`[${chargerId}] Disconnected`);

    clearInterval(heartbeatTimer);

    for (const timer of timers) {
      clearTimeout(timer);
    }

    timers.clear();
    pendingRequests.clear();
  });

  return {
    chargerId,
    ws,
    get registered() {
      return registered;
    }
  };
}

// Create 10 simulated chargers
for (let i = 0; i < TOTAL_CHARGERS; i++) {
  const chargerId = `EV${String(i + 1).padStart(4, "0")}`;

  // Stagger connections to avoid connecting all at once
  setTimeout(() => {
    chargers.push(createCharger(chargerId, i));
  }, i * 500);
}

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nStopping all simulated chargers...");

  for (const charger of chargers) {
    charger.ws.close();
  }

  setTimeout(() => process.exit(0), 1000);
});
