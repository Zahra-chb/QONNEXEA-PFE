// frontend/src/config.js
const NETWORK_IP = '10.70.106.243';  // ← YOUR BACKEND IP

export const API_URL = `http://${NETWORK_IP}:5000`;
export const SOCKET_URL = `http://${NETWORK_IP}:5000`;
export const API_BASE_URL = `http://${NETWORK_IP}:5000`;

// Fonction utilitaire
export const getCurrentIP = () => {
  return NETWORK_IP;
};