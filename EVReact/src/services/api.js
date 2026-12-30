import axios from "axios";
import { io } from "socket.io-client";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL: API_URL
});
// Fetch all chargers
export const getAllChargers = async () => {
  const response = await api.get("/api/chargers");
  return response.data;
};

// Fetch one charger
export const getChargerById = async (chargerId) => {
  const response = await api.get(
    `/api/chargers/${encodeURIComponent(chargerId)}`
  );

  return response.data;
};
export const socket = io(API_URL, {
  autoConnect: false
});