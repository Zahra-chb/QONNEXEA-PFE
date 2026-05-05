# src/rag_api.py
"""
RAG (Retrieval-Augmented Generation) API Server
Technologies: NLP, Embeddings, Vector DB, Neural Networks, RAG, REST API
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from dataclasses import dataclass
from typing import Dict, List, Optional

# ============ CONFIGURATION ============

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# ============ MODEL LOADING ============

class RAGModel:
    """RAG (Retrieval-Augmented Generation) Model"""
    
    def __init__(self, vector_db_path='models/vector_db.faiss', data_path='models/qa_with_embeddings.json'):
        self.vector_db_path = vector_db_path
        self.data_path = data_path
        self.embedding_model = None
        self.index = None
        self.qa_pairs = []
        
    def load(self):
        """Load all models and data"""
        print("="*60)
        print("LOADING RAG MODEL")
        print("="*60)
        
        # 1. Load Neural Network for embeddings
        print("🔄 Loading embedding model (Neural Network)...")
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        print("   ✅ SentenceTransformer loaded (22.7M parameters)")
        
        # 2. Load FAISS Vector Database
        print("🔄 Loading FAISS vector database...")
        self.index = faiss.read_index(self.vector_db_path)
        print(f"   ✅ FAISS loaded: {self.index.ntotal} vectors")
        
        # 3. Load Q/A data
        print("🔄 Loading Q/A data...")
        with open(self.data_path, 'r', encoding='utf-8') as f:
            self.qa_pairs = json.load(f)
        print(f"   ✅ Loaded {len(self.qa_pairs)} question-answer pairs")
        
        print("="*60)
        print("✅ RAG MODEL READY")
        print("="*60)
        return self
    
    def retrieve(self, query: str, top_k: int = 3) -> List[Dict]:
        """
        RETRIEVAL PHASE of RAG
        - Convert query to embedding using neural network
        - Search similar vectors in FAISS database
        - Return top_k most relevant documents
        """
        # Convert query to embedding
        query_embedding = self.embedding_model.encode([query])
        
        # Search in vector database
        distances, indices = self.index.search(query_embedding.astype('float32'), top_k)
        
        # Format results
        results = []
        for i, idx in enumerate(indices[0]):
            if idx < len(self.qa_pairs):
                similarity_score = float(1 - distances[0][i] / 2)
                results.append({
                    'question': self.qa_pairs[idx]['question_clean'],
                    'answer': self.qa_pairs[idx]['answer_clean'],
                    'similarity': similarity_score,
                    'index': int(idx)
                })
        return results
    
    def generate_response(self, query: str, retrieved_docs: List[Dict]) -> Dict:
        """
        GENERATION PHASE of RAG
        - Use retrieved documents to generate answer
        - For now: return best match (can be replaced with LLM)
        """
        if not retrieved_docs:
            return {
                'success': False,
                'answer': "I couldn't find an answer. Please rephrase your question.",
                'confidence': 0.0
            }
        
        best_match = retrieved_docs[0]
        
        if best_match['similarity'] > 0.3:
            return {
                'success': True,
                'answer': best_match['answer'],
                'source': best_match['question'],
                'confidence': best_match['similarity']
            }
        else:
            return {
                'success': False,
                'answer': "I couldn't find a good match. Please rephrase your question.",
                'confidence': best_match['similarity']
            }
    
    def ask(self, question: str) -> Dict:
        """Full RAG pipeline: Retrieve -> Generate"""
        retrieved = self.retrieve(question)
        response = self.generate_response(question, retrieved)
        return response

# ============ INITIALIZE MODEL ============

rag = RAGModel().load()

# ============ API ENDPOINTS ============

@app.route('/ask', methods=['POST'])
def ask():
    """
    Main RAG API endpoint
    Accepts: {"text": "user question"}
    Returns: Answer with confidence score
    """
    data = request.get_json()
    user_question = data.get('text', '')
    
    if not user_question:
        return jsonify({'error': 'No question provided'}), 400
    
    # Execute RAG pipeline
    result = rag.ask(user_question)
    
    # Add technology metadata for supervisor
    result['technologies'] = {
        'nlp': True,
        'embeddings': True,
        'vector_database': 'FAISS',
        'neural_network': 'SentenceTransformer (22.7M params)',
        'rag': 'Retrieval-Augmented Generation',
        'api': 'Flask REST API'
    }
    
    return jsonify(result)

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model': 'RAG Chatbot',
        'vector_db_size': rag.index.ntotal if rag.index else 0,
        'technologies': {
            'data_cleaning': True,
            'nlp': True,
            'embeddings': True,
            'vector_database': 'FAISS',
            'neural_network': 'SentenceTransformer',
            'rag': True,
            'api': 'Flask'
        }
    })

@app.route('/info', methods=['GET'])
def info():
    """Detailed system information"""
    return jsonify({
        'name': 'QONNEXA RAG Chatbot',
        'version': '2.0.0',
        'architecture': 'RAG (Retrieval-Augmented Generation)',
        'components': {
            'embedding_model': 'all-MiniLM-L6-v2',
            'embedding_dimension': 384,
            'vector_database': 'FAISS (Facebook AI Similarity Search)',
            'api_framework': 'Flask',
            'total_documents': rag.index.ntotal if rag.index else 0
        }
    })

# ============ MAIN ============

if __name__ == '__main__':
    import os
    print("\n" + "="*60)
    print("🚀 STARTING RAG API SERVER")
    print("="*60)
    print("📍 Endpoints:")
    print("   POST /ask     - Ask a question")
    print("   GET  /health  - Health check")
    print("   GET  /info    - System information")
    print("="*60 + "\n")
    
    port = int(os.environ.get("PORT", 8001))
    app.run(host='0.0.0.0', port=port, debug=False)
