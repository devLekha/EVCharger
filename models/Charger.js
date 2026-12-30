import mongoose from "mongoose";

const chargerSchema = new mongoose.Schema({
  chargerId: {
    type: String,
    required: true,
    unique: true
  },

  status: {
    type: String,
    default: "Unknown"
  },

  errorCode: {
    type: String,
    default: "NoError"
  },

  lastSeen: {
    type: Date
  },

  connectors: [{
    connectorId: Number,
    status: String,
    errorCode: String,
    updatedAt: Date
  }]
}, { timestamps: true });

export default mongoose.model("Charger", chargerSchema);