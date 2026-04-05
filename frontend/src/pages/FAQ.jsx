import Navbar from "../common/Navbar";
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './FAQ.css';

const FAQ = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [openItems, setOpenItems] = useState({});

  const faqItems = [
    { id: 1, question: "Is my personal data safe when using QONNEXA?", answer: "Yes. All personal information is processed securely and used only for queue management purposes. We do not share your data with third parties without your consent." },
    { id: 2, question: "Do I need to register to use the platform?", answer: "No. You can access QONNEXA directly via the tablet in the bank or by scanning the QR code. Registration is not required." },
    { id: 3, question: "What documents are required for Gold credit card?", answer: "Valid ID, proof of income, bank statements for the last 3 months, and a good credit history." },
    { id: 4, question: "How do I apply for a personal loan?", answer: "Visit any AGB branch, use our online banking platform, or through the QONNEXA app." },
    { id: 5, question: "How can I check my account balance online?", answer: "Through our online banking portal, mobile app, or by visiting any ATM." },
    { id: 6, question: "What is mobile deposit?", answer: "Mobile deposit allows you to deposit checks using your smartphone camera through our banking app." },
    { id: 7, question: "Is my feedback important?", answer: "Yes. Your feedback helps us improve services and optimize queue management." }
  ];

  const toggleItem = (id) => {
    setOpenItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredFaq = faqItems.filter(item =>
    item.question.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="faq-page">
      <Navbar />
      <div className="faq-container">
        <div className="faq-header">
          <h1 className="faq-main-title">Frequently Asked Questions</h1>
        </div>
        
        <div className="faq-search-section">
          <input
            type="text"
            placeholder="Search for a topic or keyword..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="faq-search-input"
          />
        </div>

        <div className="faq-content">
          <h2 className="faq-title">FAQ</h2>
          
          <div className="faq-list">
            {filteredFaq.length === 0 ? (
              <p className="no-results">No questions found matching your search.</p>
            ) : (
              filteredFaq.map((item) => (
                <div key={item.id} className="faq-item">
                  <button className="faq-question" onClick={() => toggleItem(item.id)}>
                    <span>{item.question}</span>
                    <span className="faq-icon">{openItems[item.id] ? '−' : '+'}</span>
                  </button>
                  {openItems[item.id] && <div className="faq-answer">{item.answer}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQ;
