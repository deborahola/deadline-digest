import argparse
import csv
from pathlib import Path
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
import joblib

def load_rows(csv_path: Path):
    X, y = [], []
    with open(csv_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for r in reader:
            t = (r.get("text") or "").strip()
            lab = r.get("label")
            if t and lab is not None and lab != "":
                X.append(t)
                y.append(int(lab))
    return X, y

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv", type=Path, help="Labeled rows CSV (text,label)")
    ap.add_argument("--out", type=Path, default=Path("../../models/row_clf.joblib"), help="Output model path")
    args = ap.parse_args()

    X, y = load_rows(args.csv)

    pipe = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1,2), min_df=2, max_df=0.9)),
        ("clf", LogisticRegression(max_iter=2000, class_weight="balanced")),
    ])

    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    pipe.fit(Xtr, ytr)
    preds = pipe.predict(Xte)
    print(classification_report(yte, preds, digits=3))

    args.out.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipe, args.out)
    print(f"Saved model to {args.out}")

if __name__ == "__main__":
    main()
