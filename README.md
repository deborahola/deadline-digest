# 🗓️ Deadline Digest 🗓️

### Extract academic task deadlines from your course syllabus and easily add them to your calendar.

<img src="frontend/public/deadline-digest-screenshot.png" width="630" alt='Main Deadline Digest Screen' />

---

## 🛠️ Tech Stack

- React + Vite
- TypeScript
- Tailwind CSS
- Python
- FastAPI
- scikit‑learn
- Tesseract OCR

---

## 👩‍💻 Quick Start (Local Dev)

### Backend

```bash
cd backend
python -m venv .venv

# macOS/Linux
source .venv/bin/activate
# Windows: .venv\Scripts\activate

pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 5001 --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (default Vite port). Click **Upload Syllabus** and try one of the sample PDFs from `backend/samples`.
