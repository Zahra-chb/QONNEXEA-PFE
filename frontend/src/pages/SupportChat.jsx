import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../common/Navbar';
import './SupportChat.css';

// ✅ CHANGE THIS LINE - use local API instead of Cloud Run
const API_URL = 'https://qonnexa-llama-807930488959.europe-west9.run.app';

const SupportChat = () => {
  const location = useLocation();
  const [messages, setMessages] = useState([
    { sender: 'bot', text: "Hello! I'm the QONNEXA assistant. Ask me anything about AGB Bank.", time: new Date().toLocaleTimeString() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(true); // 👈 AJOUTÉ
  const messagesEndRef = useRef(null);

  // Reset chat when navigating to this page
  useEffect(() => {
    // Reset messages to default when page loads
    setMessages([
      { sender: 'bot', text: "Hello! I'm the QONNEXA assistant. Ask me anything about AGB Bank.", time: new Date().toLocaleTimeString() }
    ]);
    setInput('');
    scrollToBottom();
  }, [location.key]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { sender: 'user', text: input, time: new Date().toLocaleTimeString() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: input })
      });
      const data = await response.json();

      const botMessage = { 
        sender: 'bot', 
        text: data.answer, 
        time: new Date().toLocaleTimeString(),
        source: data.source
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, { 
        sender: 'bot', 
        text: 'Sorry, an error occurred. Please try again.', 
        time: new Date().toLocaleTimeString() 
      }]);
    }
    setLoading(false);
  };

  const quickActions = [
    'How do I open an account at AGB?',
    'What are the branch opening hours?',
    'How do I activate my bank card?',
    'How can I contact customer service?'
  ];

  // 👈 AJOUTÉ - Fonction pour afficher/cacher
  const toggleQuickActions = () => {
    setShowQuickActions(!showQuickActions);
  };

  return (
    <div className="support-chat-page">
      <Navbar />
      <div className="chat-container">
        <div className="chat-header">
          <h1>QONNEXA Support</h1>
          <p>AI Assistant - Ask your questions about AGB</p>
        </div>

        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message ${msg.sender}`}>
              {msg.sender === 'bot' && <div className="message-avatar">🤖</div>}
              {msg.sender === 'user' && <div className="message-avatar user-avatar">👤</div>}
              <div className="message-content">
                <p>{msg.text}</p>
                {msg.source && <small style={{ color: '#999', fontSize: '10px' }}>Source: {msg.source}</small>}
                <span className="message-time">{msg.time}</span>
              </div>
            </div>
          ))}
          {loading && (
            <div className="message bot">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <p>🤔 Looking for an answer...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 👆 AJOUTÉ - Bouton pour afficher/cacher les questions rapides */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '8px 12px 0 0' }}>
          <button
            onClick={toggleQuickActions}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '12px',
              color: '#0B2E59',
              cursor: 'pointer',
              padding: '5px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            {showQuickActions ? '🔽 Hide quick questions' : '🔼 Show quick questions'}
          </button>
        </div>

        {/* 👆 MODIFIÉ - Ajout de la condition showQuickActions */}
        {showQuickActions && (
          <div className="quick-actions">
            {quickActions.map((action, index) => (
              <button key={index} className="quick-action-btn" onClick={() => {
                setInput(action);
                setTimeout(() => sendMessage(), 100);
              }}>
                <span className="action-icon">💬</span>
                <span className="action-text">{action.length > 35 ? action.substring(0, 35) + '...' : action}</span>
              </button>
            ))}
          </div>
        )}

        <div className="chat-input-area">
          <input 
            type="text" 
            className="chat-input" 
            placeholder="Ask your question about AGB..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          />
          <button className="send-btn" onClick={sendMessage} disabled={loading}>
            Send →
          </button>
        </div>
      </div>
    </div>
  );
};

export default SupportChat;