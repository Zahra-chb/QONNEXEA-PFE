import Navbar from "../common/Navbar";
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './SupportChat.css';

const SupportChat = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: "Hello! I'm your QONNEXA virtual assistant. How can I help you with your queue management today?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const quickActions = [
    { text: 'Check my position', icon: '📍' },
    { text: 'Estimated wait time', icon: '⏱️' },
    { text: 'Cancel ticket', icon: '❌' },
    { text: 'New ticket', icon: '🎫' },
    { text: 'Services', icon: '🏦' },
    { text: 'Contact', icon: '📞' }
  ];

  const getBotResponse = (userMessage) => {
    const lowerMsg = userMessage.toLowerCase();
    if (lowerMsg.includes('position')) return "Your current position is #18. There are 5 people ahead of you.";
    if (lowerMsg.includes('wait time')) return "Estimated wait time is 20 minutes.";
    if (lowerMsg.includes('cancel')) return "To cancel your ticket, please visit any branch or call our support.";
    if (lowerMsg.includes('new ticket')) return "You can create a new ticket from the tablet in the bank.";
    if (lowerMsg.includes('service')) return "We offer: Account Opening, Withdrawal, Deposit, Loan, Complaint, and Currency Exchange.";
    return "Thank you for your message. A support agent will assist you shortly.";
  };

  const handleSendMessage = () => {
    if (!message.trim()) return;
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages(prev => [...prev, { id: prev.length + 1, sender: 'user', text: message, time: currentTime }]);
    setMessage('');
    setTimeout(() => {
      setMessages(prev => [...prev, { id: prev.length + 1, sender: 'bot', text: getBotResponse(message), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    }, 500);
  };

  const handleQuickAction = (action) => {
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages(prev => [...prev, { id: prev.length + 1, sender: 'user', text: action.text, time: currentTime }]);
    setTimeout(() => {
      setMessages(prev => [...prev, { id: prev.length + 1, sender: 'bot', text: getBotResponse(action.text), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    }, 500);
  };

  return (
    <div className="support-chat-page">
      <Navbar />
      <div className="chat-container">
        <div className="chat-header">
          <h1>QONNEXA Support</h1>
          <p>How can we help you today?</p>
        </div>
        <div className="chat-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.sender}`}>
              {msg.sender === 'bot' && <div className="message-avatar">🤖</div>}
              {msg.sender === 'user' && <div className="message-avatar user-avatar">👤</div>}
              <div className="message-content">
                <p>{msg.text}</p>
                <span className="message-time">{msg.time}</span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
        <div className="quick-actions">
          {quickActions.map((action, index) => (
            <button key={index} className="quick-action-btn" onClick={() => handleQuickAction(action)}>
              <span className="action-icon">{action.icon}</span>
              <span className="action-text">{action.text}</span>
            </button>
          ))}
        </div>
        <div className="chat-input-area">
          <input type="text" className="chat-input" placeholder="Type your message..." value={message} onChange={(e) => setMessage(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()} />
          <button className="send-btn" onClick={handleSendMessage}>Send →</button>
        </div>
      </div>
    </div>
  );
};

export default SupportChat;
