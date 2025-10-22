import os
from functools import lru_cache
from typing import List
import joblib

MODEL_PATH = os.getenv("ROW_CLF_PATH", "models/row_clf.joblib")
USE_ROW_CLF = os.getenv("USE_ROW_CLF", "1") == "1"

@lru_cache(maxsize=1)
def _load_model():
    if not USE_ROW_CLF:
        return None
    try:
        return joblib.load(MODEL_PATH)
    except Exception:
        return None

def deadline_probs(lines: List[str]) -> List[float]:
    model = _load_model()
    if model is None:
        return [1.0 for _ in lines]
    return model.predict_proba(lines)[:, 1].tolist()
