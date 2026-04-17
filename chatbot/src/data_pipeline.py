# src/data_pipeline.py
"""
Data Pipeline for Chatbot
Performs: Data Cleaning -> Embeddings -> Vector Database
Technologies: NLP, Neural Networks (SentenceTransformer), FAISS
"""

import re
import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
import os

class DataPipeline:
    """Complete data pipeline for chatbot preprocessing"""
    
    def __init__(self, input_path='data/qa_data.json', output_dir='models/'):
        self.input_path = input_path
        self.output_dir = output_dir
        self.qa_pairs = []
        self.embeddings = None
        self.index = None
        
    def load_data(self):
        """Load raw Q/A data from JSON file"""
        print("📚 Loading raw data...")
        with open(self.input_path, 'r', encoding='utf-8') as f:
            self.qa_pairs = json.load(f)
        print(f"   ✅ Loaded {len(self.qa_pairs)} question-answer pairs")
        return self
    
    def clean_text(self, text):
        """
        NLP Text Cleaning
        - Removes weird spacing
        - Removes special characters
        - Normalizes whitespace
        """
        # Fix broken words like "sect or" -> "sector"
        text = re.sub(r'(\w)\s+(\w)', r'\1\2', text)
        # Remove special characters
        text = re.sub(r'[^\w\s\.\,\?\-\'\"]', ' ', text)
        # Normalize multiple spaces
        text = re.sub(r'\s+', ' ', text)
        return text.strip()
    
    def clean_all_data(self):
        """Apply cleaning to all questions and answers"""
        print("🧹 Cleaning data (NLP preprocessing)...")
        for qa in self.qa_pairs:
            qa['question_clean'] = self.clean_text(qa['question'])
            qa['answer_clean'] = self.clean_text(qa['answer'])
        
        # Save cleaned data
        cleaned_path = 'data/qa_data_cleaned.json'
        with open(cleaned_path, 'w', encoding='utf-8') as f:
            json.dump(self.qa_pairs, f, ensure_ascii=False, indent=2)
        print(f"   ✅ Cleaned data saved to {cleaned_path}")
        return self
    
    def create_embeddings(self):
        """
        Create embeddings using Neural Network (SentenceTransformer)
        This is a deep learning model with 22.7M parameters
        """
        print("🧠 Creating embeddings (Neural Network)...")
        print("   Model: all-MiniLM-L6-v2 (22.7M parameters)")
        
        # Load neural network model
        model = SentenceTransformer('all-MiniLM-L6-v2')
        
        # Extract questions
        questions = [qa['question_clean'] for qa in self.qa_pairs]
        
        # Generate embeddings (vectors of 384 dimensions)
        self.embeddings = model.encode(questions)
        print(f"   ✅ Embeddings shape: {self.embeddings.shape}")
        return self
    
    def build_vector_database(self):
        """
        Build FAISS Vector Database
        FAISS = Facebook AI Similarity Search
        Used for efficient similarity search in vector space
        """
        print("🗄️ Building vector database (FAISS)...")
        
        dimension = self.embeddings.shape[1]
        self.index = faiss.IndexFlatL2(dimension)
        self.index.add(self.embeddings.astype('float32'))
        
        print(f"   ✅ Vector DB created: {self.index.ntotal} vectors indexed")
        print(f"   📊 Vector dimension: {dimension}")
        return self
    
    def save(self):
        """Save vector database and metadata"""
        os.makedirs(self.output_dir, exist_ok=True)
        
        # Save FAISS index
        index_path = os.path.join(self.output_dir, 'vector_db.faiss')
        faiss.write_index(self.index, index_path)
        
        # Save Q/A pairs with embeddings
        data_path = os.path.join(self.output_dir, 'qa_with_embeddings.json')
        with open(data_path, 'w', encoding='utf-8') as f:
            json.dump(self.qa_pairs, f, ensure_ascii=False, indent=2)
        
        print(f"💾 Saved:")
        print(f"   - Vector DB: {index_path}")
        print(f"   - Metadata: {data_path}")
        return self
    
    def run(self):
        """Execute full pipeline"""
        print("="*60)
        print("DATA PIPELINE EXECUTION")
        print("Technologies: NLP | Neural Networks | Vector DB")
        print("="*60)
        
        self.load_data()
        self.clean_all_data()
        self.create_embeddings()
        self.build_vector_database()
        self.save()
        
        print("="*60)
        print("✅ PIPELINE COMPLETED SUCCESSFULLY")
        print("="*60)
        return self

if __name__ == '__main__':
    pipeline = DataPipeline()
    pipeline.run()