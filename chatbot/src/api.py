# src/api.py - LIGHT VERSION
from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import os
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def normalize_text(text):
    text = re.sub(r'\s+', ' ', text or '').strip()
    text = re.sub(r'\s+([.,!?;:])', r'\1', text)
    return text


def summarize_answer(answer, max_words=60):
    """
    Raccourcit la réponse à max_words mots
    Exemple: 500 mots → 60 mots + "..."
    """
    answer = normalize_text(answer)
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

CASUAL_RESPONSES = {
    "hi": "Hello! I can help you with AGB banking services, accounts, cards, loans, agencies, and opening hours.",
    "hello": "Hello! I can help you with AGB banking services, accounts, cards, loans, agencies, and opening hours.",
    "hey": "Hello! I can help you with AGB banking services, accounts, cards, loans, agencies, and opening hours.",
    "how are you": "I'm doing well, thank you. Ask me anything about AGB services and I will help.",
    "how are u": "I'm doing well, thank you. Ask me anything about AGB services and I will help.",
    "what are you saying": "Sorry, I may have misunderstood. Please ask me a specific question about AGB services.",
    "what are u saying": "Sorry, I may have misunderstood. Please ask me a specific question about AGB services.",
    "i didnt tell u that question": "You're right, sorry. I did not find a good match. Please ask a clear question about AGB services.",
}

@app.route('/ask', methods=['POST'])
def ask():
    data = request.get_json()
    user_question = normalize_text(data.get('text', ''))
    normalized_question = user_question.lower().strip(" ?!.")

    if not user_question:
        return jsonify({
            "success": False,
            "answer": "Please write a question about AGB services.",
            "source": None
        })

    if normalized_question in CASUAL_RESPONSES:
        return jsonify({
            "success": True,
            "answer": CASUAL_RESPONSES[normalized_question],
            "source": "General assistant response"
        })

    if len(user_question.split()) < 3:
        return jsonify({
            "success": False,
            "answer": "Please ask a more specific question about AGB services.",
            "source": None
        })
    
    user_vector = vectorizer.transform([user_question])
    similarities = cosine_similarity(user_vector, question_vectors)[0]
    
    best_index = similarities.argmax()
    best_score = similarities[best_index]
    
    if best_score > 0.45:
        best_match = qa_pairs[best_index]
        short_answer = summarize_answer(best_match["answer"])
        return jsonify({
            "success": True,
            "answer": short_answer,
            "source": normalize_text(best_match["question"])
        })
    else:
        return jsonify({
            "success": False,
            "answer": "I couldn't find a reliable answer for that. Please ask a specific question about AGB accounts, cards, loans, agencies, or opening hours.",
            "source": None
        })

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "questions": len(qa_pairs)})

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 8001))
    app.run(host='0.0.0.0', port=port, debug=False)
