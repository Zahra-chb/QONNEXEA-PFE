# chatbot/src/create_index.py
import json
import os
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Load data
data_path = os.path.join(base_dir, "data", "qa_data.json")
with open(data_path, "r", encoding="utf-8") as f:
    qa_pairs = json.load(f)

print(f"📚 Loading {len(qa_pairs)} questions")

# Load model
print("🔄 Loading AI model (first time may take 1-2 minutes)...")
model = SentenceTransformer('all-MiniLM-L6-v2')

# Create vectors
print("🔄 Creating vectors...")
questions = [q["question"] for q in qa_pairs]
question_vectors = model.encode(questions)

# Create FAISS index
dimension = question_vectors.shape[1]
index = faiss.IndexFlatL2(dimension)
index.add(question_vectors.astype('float32'))

# Save
index_path = os.path.join(base_dir, "models", "qa_index.faiss")
faiss.write_index(index, index_path)

pairs_path = os.path.join(base_dir, "data", "qa_pairs.json")
with open(pairs_path, "w", encoding="utf-8") as f:
    json.dump(qa_pairs, f, ensure_ascii=False, indent=2)

print(f"✅ Index created!")
print(f"   - Index: {index_path}")
print(f"   - Data: {pairs_path}")