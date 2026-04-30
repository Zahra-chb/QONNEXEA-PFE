// frontend/src/config.js
const NETWORK_IP = '10.98.148.243';  // ← UPDATE THIS

export const API_URL = `http://${NETWORK_IP}:5000`;
export const SOCKET_URL = `http://${NETWORK_IP}:5000`;
export const API_BASE_URL = `http://${NETWORK_IP}:5000`;

// Fonction utilitaire
export const getCurrentIP = () => {
  return NETWORK_IP;
};