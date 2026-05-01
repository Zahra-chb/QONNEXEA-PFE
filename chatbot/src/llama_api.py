# src/llama_api.py
import os
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS
from groq import Groq

# Charger les variables d'environnement
load_dotenv()

# Récupérer la clé API depuis .env
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Créer l'application Flask
app = Flask(__name__)
CORS(app)

# Vérifier que la clé est chargée
if not GROQ_API_KEY:
    print("❌ ERREUR: GROQ_API_KEY non trouvée dans .env")
    exit(1)

# Initialiser le client Groq
client = Groq(api_key=GROQ_API_KEY)

print("="*60)
print("🤖 CHATBOT AVEC LLAMA 3 (GROQ API)")
print("="*60)
print("✅ API prête sur http://localhost:8001")
print("📌 Le chatbot utilise l'IA Llama 3 pour répondre")
print("="*60)

@app.route('/ask', methods=['POST'])
def ask():
    data = request.get_json()
    user_question = data.get('text', '')
    
    if not user_question:
        return jsonify({"error": "No question provided"}), 400
    
    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": """Tu es QONNEXA, un assistant pour la banque AGB (Algerian Gulf Bank).
                    
RÈGLES:
1. Réponds de manière courte (2-3 phrases maximum)
2. Sois professionnel et utile
3. Si tu ne sais pas, dis-le honnêtement"""
                },
                {
                    "role": "user",
                    "content": user_question
                }
            ],
            temperature=0.7,
            max_tokens=300
        )
        
        answer = completion.choices[0].message.content
        
        return jsonify({
            "success": True,
            "answer": answer,
            "model": "Llama 3 (Groq API)"
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "answer": f"Désolé, une erreur est survenue: {str(e)}",
            "model": "error"
        }), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        "status": "ok",
        "model": "Llama 3 via Groq"
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8001, debug=True)