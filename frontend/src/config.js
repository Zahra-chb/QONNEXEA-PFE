// frontend/src/config.js

const getBackendUrl = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  return `http://${hostname}:5000`;
};

const BACKEND_URL = getBackendUrl();
export const API_BASE_URL = BACKEND_URL;
export const API_URL = BACKEND_URL;
export const SOCKET_URL = BACKEND_URL;