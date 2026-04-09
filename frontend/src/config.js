// frontend/src/config.js

const getBackendUrl = () => {
  const hostname = window.location.hostname;
  
  // If on localhost
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  
  // If on a network IP
  return `http://${hostname}:5000`;
};

// For development, always use localhost if running locally
const BACKEND_URL = 'http://localhost:5000';
// frontend/src/config.js

// Hardcode to localhost for now (since you're testing locally)
// frontend/src/config.js

export const API_URL = 'http://localhost:5000';
export const SOCKET_URL = 'http://localhost:5000';
export const API_BASE_URL = 'http://localhost:5000';

// Also export the function for dynamic use if needed
export const getCurrentIP = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'localhost';
  }
  return hostname;
};