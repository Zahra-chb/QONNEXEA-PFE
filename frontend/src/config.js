// frontend/src/config.js

const NETWORK_IP = 'qonnexa-backend-807930488959.europe-west9.run.app';

export const API_URL = `https://${NETWORK_IP}`;
export const SOCKET_URL = `https://${NETWORK_IP}`;
export const API_BASE_URL = `https://${NETWORK_IP}`;

// Fonction utilitaire
export const getCurrentIP = () => {
  return NETWORK_IP;
};