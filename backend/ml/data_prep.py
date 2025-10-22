import io, csv, sys
from pathlib import Path
import pdfplumber
from pdf2image import convert_from_bytes
import pytesseract
from PIL import Image
import re

def clean(s):
    return re.sub(r"\s+", " ", (s or "")).strip()

def page_texts_with_ocr(pdf_path: Path):
    b = pdf_path.read_bytes()
    texts = []
    with pdfplumber.open(io.BytesIO(b)) as pdf:
        for page in pdf.pages:
            try:
                pt = page.extract_text() or ""
            except Exception:
                pt = ""
            texts.append(pt)
    if any(len(t.strip()) == 0 for t in texts):
        images = convert_from_bytes(b, dpi=200)
        for i, t in enumerate(texts):
            if not t.strip():
                img: Image.Image = images[i]
                texts[i] = pytesseract.image_to_string(img) or ""
    return texts

def extract_rows(pdf_path: Path):
    b = pdf_path.read_bytes()
    rows = []
    with pdfplumber.open(io.BytesIO(b)) as pdf:
        for pageno, page in enumerate(pdf.pages, start=1):
            # table rows
            try:
                tables = page.extract_tables() or []
            except Exception:
                tables = []
            for tbl in tables:
                for row in tbl or []:
                    cells = [clean(str(c) if c is not None else "") for c in row]
                    joined = " | ".join([c for c in cells if c])
                    if joined:
                        rows.append((pageno, "table", joined))
            # plain text lines
            try:
                pt = page.extract_text() or ""
            except Exception:
                pt = ""
            for ln in pt.splitlines():
                s = clean(ln)
                if s:
                    rows.append((pageno, "text", s))
    # OCR
    texts = page_texts_with_ocr(pdf_path)
    for i, pt in enumerate(texts, start=1):
        for ln in (pt or "").splitlines():
            s = clean(ln)
            if s:
                rows.append((i, "ocr", s))
    return rows

def main():
    if len(sys.argv) < 3:
        print("Usage: python data_prep.py <out_csv> <pdf1> [pdf2 ...]")
        sys.exit(1)
    out_csv = Path(sys.argv[1])
    pdfs = [Path(p) for p in sys.argv[2:]]
    out_csv.parent.mkdir(parents=True, exist_ok=True)
    with open(out_csv, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["text", "label", "page", "source", "file"])
        for pdf in pdfs:
            for page, source, text in extract_rows(pdf):
                w.writerow([text, "", page, source, pdf.name])
    print(f"Wrote {out_csv}")

if __name__ == "__main__":
    main()
