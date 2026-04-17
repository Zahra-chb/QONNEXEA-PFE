# src/extract_pdf.py - CORRECTED VERSION
import re
import json
import PyPDF2
import os

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def extract_text_from_pdf(pdf_path):
    with open(pdf_path, 'rb') as file:
        reader = PyPDF2.PdfReader(file)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
    return text

def parse_qa_from_text(text):
    # New pattern that matches "Question 1: ... Answer: ..."
    pattern = r"Question\s+(\d+):\s*(.+?)\s+Answer:\s*(.+?)(?=\n\s*Question\s+\d+:|$)"
    matches = re.findall(pattern, text, re.DOTALL | re.IGNORECASE)
    
    qa_pairs = []
    for match in matches:
        # Clean up the text (remove extra spaces and newlines)
        question = re.sub(r'\s+', ' ', match[1]).strip()
        answer = re.sub(r'\s+', ' ', match[2]).strip()
        qa_pairs.append({
            "id": match[0],
            "question": question,
            "answer": answer
        })
    return qa_pairs

# Extract from PDFs
pdf1_path = os.path.join(base_dir, "data", "datasetShahyy.pdf")
pdf2_path = os.path.join(base_dir, "data", "datasetZahra.pdf")

print(f"Extracting from {pdf1_path}")
text1 = extract_text_from_pdf(pdf1_path)
qa1 = parse_qa_from_text(text1)
print(f"  Found {len(qa1)} Q/A pairs")

print(f"Extracting from {pdf2_path}")
text2 = extract_text_from_pdf(pdf2_path)
qa2 = parse_qa_from_text(text2)
print(f"  Found {len(qa2)} Q/A pairs")

all_qa = qa1 + qa2
print(f"\n✅ Total: {len(all_qa)} Q/A pairs")

# Save
output_path = os.path.join(base_dir, "data", "qa_data.json")
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(all_qa, f, ensure_ascii=False, indent=2)

print(f"💾 Saved to {output_path}")

# Print first question as a test
if len(all_qa) > 0:
    print(f"\n📖 First question: {all_qa[0]['question'][:100]}...")