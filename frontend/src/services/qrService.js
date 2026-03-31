// frontend/src/services/qrService.js

class QRService {
  constructor() {
    this.currentToken = null;
    this.tokenExpiry = null;
    this.updateInterval = null;
    this.listeners = [];
  }

  getCurrentHost() {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'localhost';
    }
    return hostname;
  }

  generateToken() {
    const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
    let token = '';
    for (let i = 0; i < 8; i++) {
      token += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return token;
  }

  getCurrentToken() {
    const now = new Date();
    
    if (this.currentToken && this.tokenExpiry && now < this.tokenExpiry) {
      return this.currentToken;
    }
    
    this.currentToken = this.generateToken();
    this.tokenExpiry = new Date(now.getTime() + 60 * 60 * 1000);
    
    localStorage.setItem('qr_token', this.currentToken);
    localStorage.setItem('qr_token_expiry', this.tokenExpiry.toISOString());
    
    this.notifyListeners();
    
    return this.currentToken;
  }
  
  loadSavedToken() {
    const savedToken = localStorage.getItem('qr_token');
    const savedExpiry = localStorage.getItem('qr_token_expiry');
    
    if (savedToken && savedExpiry) {
      const expiryDate = new Date(savedExpiry);
      if (expiryDate > new Date()) {
        this.currentToken = savedToken;
        this.tokenExpiry = expiryDate;
        return true;
      }
    }
    return false;
  }
  
  getCurrentQRUrl() {
    const token = this.getCurrentToken();
    const host = this.getCurrentHost();
    const port = '3000';
    
    console.log('Generating QR URL with host:', host, 'token:', token);
    
    if (host === 'localhost') {
      return `http://localhost:${port}/qonnexea?token=${token}`;
    }
    return `http://${host}:${port}/qonnexea?token=${token}`;
  }
  
  validateToken(token) {
    const savedToken = localStorage.getItem('qr_token');
    const savedExpiry = localStorage.getItem('qr_token_expiry');
    
    if (!savedToken) return { valid: true };
    
    if (savedExpiry && new Date(savedExpiry) < new Date()) {
      return { valid: true, expired: true };
    }
    
    return { valid: true };
  }
  
  getTimeRemaining() {
    if (!this.tokenExpiry) return 0;
    const remaining = this.tokenExpiry - new Date();
    return Math.max(0, remaining);
  }
  
  formatTimeRemaining() {
    const ms = this.getTimeRemaining();
    if (ms <= 0) return 'Expired';
    const hours = Math.floor(ms / (60 * 60 * 1000));
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }
  
  addListener(callback) {
    this.listeners.push(callback);
  }
  
  notifyListeners() {
    this.listeners.forEach(callback => callback(this.currentToken, this.tokenExpiry));
  }
  
  startAutoRefresh() {
    this.loadSavedToken();
    this.getCurrentToken();
    
    this.updateInterval = setInterval(() => {
      const oldToken = this.currentToken;
      const newToken = this.getCurrentToken();
      
      if (oldToken !== newToken) {
        this.notifyListeners();
      }
    }, 30000);
  }
  
  stopAutoRefresh() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }
}

const qrService = new QRService();
export default qrService;