import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";
import Charger from "./models/Charger.js";
import { connectDB } from "./config/db.js";
import { startOCPPServer } from "./ocppServer.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173"
  }
});
app.get("/api/chargers", async (req, res) => {
  try {
    const chargers = await Charger.find()
      // .sort({ chargerId: 1 })
      // .lean();
console.log("chargers")
    res.json(chargers);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch chargers"
    });
  }
});
app.get("/api/chargers/:id", async (req, res) => {
  try {
    const charger = await Charger.findOne({
      chargerId: req.params.id
    });

    if (!charger) {
      return res.status(404).json({
        message: "Charger not found"
      });
    }

    res.json(charger);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch charger"
    });
  }
});

app.get("/", (req, res) => {
  res.send("EV Charger Backend Running");
});

const startServer = async () => {
  await connectDB();

  startOCPPServer(io);

  server.listen(process.env.PORT || 5000, () => {
    console.log("Express server running");
  });
};

startServer();