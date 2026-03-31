// frontend/src/config.js

const getBackendUrl = () => {
  const hostname = window.location.hostname;
  
  // Si on est sur localhost
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  
  // Si on est sur une IP réseau (comme 10.197.202.243)
  // Utilise la même IP que celle du navigateur
  return `http://${hostname}:5000`;
};

const BACKEND_URL = getBackendUrl();
export const API_BASE_URL = BACKEND_URL;
export const API_URL = BACKEND_URL;
export const SOCKET_URL = BACKEND_URL;