# src/api.py - LIGHT VERSION
from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import os
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def summarize_answer(answer, max_words=60):
    """
    Raccourcit la réponse à max_words mots
    Exemple: 500 mots → 60 mots + "..."
    """
    words = answer.split()
    if len(words) > max_words:
        short_answer = ' '.join(words[:max_words]) + '...'
        return short_answer
    return answer
app = Flask(__name__)
CORS(app)

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Load Q/A data
data_path = os.path.join(base_dir, "data", "qa_data.json")
with open(data_path, "r", encoding="utf-8") as f:
    qa_pairs = json.load(f)

print(f"Loaded {len(qa_pairs)} questions")

# Prepare search
questions = [q["question"] for q in qa_pairs]
vectorizer = TfidfVectorizer()
question_vectors = vectorizer.fit_transform(questions)

print("API ready on port 8001")

@app.route('/ask', methods=['POST'])
def ask():
    data = request.get_json()
    user_question = data.get('text', '')
    
    user_vector = vectorizer.transform([user_question])
    similarities = cosine_similarity(user_vector, question_vectors)[0]
    
    best_index = similarities.argmax()
    best_score = similarities[best_index]
    
    if best_score > 0.3:
        best_match = qa_pairs[best_index]
        short_answer = summarize_answer(best_match["answer"])
        return jsonify({
            "success": True,
            "answer": short_answer,
            "source": best_match["question"]
        })
    else:
        return jsonify({
            "success": False,
            "answer": "I couldn't find an answer. Please rephrase your question.",
            "source": None
        })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "questions": len(qa_pairs)})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8001, debug=True)