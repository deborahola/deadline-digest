import io
import os
import re
from typing import List, Dict, Any, Optional, Tuple
from dateutil import parser as dtparser
from datetime import datetime
import pdfplumber
from ml_infer import deadline_probs


ROW_PROB_THRESHOLD = 0.91#float(os.getenv("ROW_PROB_THRESHOLD", "0.90"))    # tweak


MONTH_PAT = r"""
    (?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?|(?:January|February|March|April|May|June|July|August|September|October|November|December))
"""

# like 9/23, 10/9, 04/07
SLASH_DATE_PAT = r"\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b"
# like Oct 9, October 9
MONTH_DAY_PAT = rf"\b{MONTH_PAT}\s+\d{{1,2}}\b"
TIME_PAT = r"(\b(?:1[0-2]|0?[1-9]):?[0-5]?\d\s?(?:[ap]m)\b|\b(?:1[0-2]|0?[1-9])\s?(?:[ap]m)\b)"
# words indicating a deadline row has a task
TASK_KEYWORDS = [
    "exam", "final", "midterm", "quiz", "assignment", "written assign", "article quiz",
    "project", "presentation", "paper", "problem set", "homework", "plan", "due",
]

TERM_MAP = {
    "spring": (1, 5),
    "summer": (5, 8),
    "fall":   (8, 12),
}

TYPE_MAP = [
    (r"\bfinal\b", "Exam"),
    (r"\bmidterm\b", "Exam"),
    (r"\bexam\b", "Exam"),
    (r"\bquiz\b", "Quiz"),
    (r"\barticle\s*quiz\b", "Quiz"),
    (r"\bassignment\b", "Assignment"),
    (r"\bwritten\s*assign\w*\b", "Assignment"),
    (r"\bproject\b", "Project"),
    (r"\bpresentation\b", "Presentation"),
    (r"\bpaper\b", "Paper"),
    (r"\bplan\b", "Assignment"),
]

HEADER_HINTS = ["ASSIGNMENT", "TITLE", "DUE", "DATE", "WEEK", "DISCUSS IN CLASS / DUE"]


def _clean(s: Optional[str]) -> str:
    if not s:
        return ""
    return re.sub(r"\s+", " ", s).strip()


def guess_term_year(full_text: str) -> Tuple[Optional[str], Optional[int]]:
    text = full_text.lower()
    # "FALL 2025", etc.
    term = None
    year = None

    m = re.search(r"\b(fall|spring|summer|autumn)\s+(\d{4})\b", text, re.I)
    if m:
        term = m.group(1).title()
        year = int(m.group(2))
        return term, year

    m = re.search(r"\b(fall|spring|summer|autumn)\s+semester\s+(\d{4})\b", text, re.I)
    if m:
        term = m.group(1).title()
        year = int(m.group(2))
        return term, year

    m = re.search(r"\b(F|FA|Fall|Sp|SP|Spring|Su|SU|Summer)[\s-]?(')?(\d{2})\b", text, re.I)
    if m:
        code = m.group(1).lower()
        yy = int(m.group(3))
        year = 2000 + yy
        if code.startswith("f"):
            term = "Fall"
        elif code.startswith("sp"):
            term = "Spring"
        elif code.startswith("su"):
            term = "Summer"
        return term, year

    return None, None


def detect_type(title: str) -> str:
    t = title.lower()
    for pat, label in TYPE_MAP:
        if re.search(pat, t):
            return label
    return "Assignment"


def _find_date_strings(text: str) -> List[str]:
    hits = []
    for m in re.finditer(SLASH_DATE_PAT, text):
        hits.append(m.group(0))
    for m in re.finditer(MONTH_DAY_PAT, text, re.I):
        hits.append(m.group(0))
    return hits


def _find_times(text: str) -> List[str]:
    return [m.group(0) for m in re.finditer(TIME_PAT, text, re.I)]


def _infer_year_from_context(month: int, term: Optional[str], year: Optional[int]) -> Optional[int]:
    if year:
        return year
    if term:
        start_m, end_m = TERM_MAP.get(term.lower(), (1, 12))
        now_year = datetime.now().year
        if start_m <= month <= end_m:
            return now_year
        if term.lower() == "spring":
            return now_year
        if term.lower() in ("fall", "autumn", "summer"):
            return now_year
    return datetime.now().year


def normalize_date(date_str: str, term: Optional[str], year_hint: Optional[int]) -> Optional[str]:
    try:
        dt = None
        m = re.search(SLASH_DATE_PAT, date_str)
        if m and not m.group(3):
            month = int(m.group(1))
            y = _infer_year_from_context(month, term, year_hint)
            dt = dtparser.parse(f"{date_str}/{y}")
        else:
            default_year = year_hint or datetime.now().year
            dt = dtparser.parse(date_str, default=datetime(default_year, 1, 1))
            if dt.year == 1900:
                month = dt.month
                dt = dt.replace(year=_infer_year_from_context(month, term, year_hint) or default_year)
        return dt.date().isoformat()
    except Exception:
        return None


def looks_like_task_row(text: str) -> bool:
    t = text.lower()
    return any(k in t for k in TASK_KEYWORDS) and bool(_find_date_strings(t))


def title_from_row(text: str) -> str:
    t = _clean(text)
    t = re.split(r"\bdue\b", t, flags=re.I)[0]  # everything before "Due"
    t = re.split(r"\bby\b", t, flags=re.I)[0]

    t2 = re.sub(SLASH_DATE_PAT, "", t)
    t2 = re.sub(MONTH_DAY_PAT, "", t2, flags=re.I)
    t2 = re.sub(TIME_PAT, "", t2, flags=re.I)

    t2 = re.sub(r"\b(Due\s*@?\s*\d{1,2}:?\d{0,2}\s?[ap]m)\b", "", t2, flags=re.I)
    t2 = re.sub(r"\bBegins\b.*\bEnds\b.*", "", t2, flags=re.I)
    t2 = re.sub(r"\bby\s*\d{1,2}:?\d{0,2}\s?[ap]m\b", "", t2, flags=re.I)
    t2 = re.sub(r"\s+\|\s+", " ", t2)

    candidates = [seg.strip("-–|: ") for seg in re.split(r"[|•·\t]", t2) if seg.strip()]
    candidates.sort(key=lambda s: -len(s))
    if candidates:
        return candidates[0][:160]
    return t[:160]


def type_from_row(text: str) -> str:
    return detect_type(text)


def is_deadline_candidate(text: str) -> bool:
    """
    Decide whether a row/line is a real deadline.
    We require a DATE, and then accept if prob. >= thresh.
    """
    t = _clean(text)
    if not t:
        return False

    has_date = bool(_find_date_strings(t))
    if not has_date:
        return False

    # has_kw = any(k in t.lower() for k in TASK_KEYWORDS)

    try:
        prob = deadline_probs([t])[0]
    except Exception:
        prob = 1.0

    return (prob >= ROW_PROB_THRESHOLD) #or has_kw


def extract_from_table_rows(page) -> List[Dict[str, Any]]:
    events: List[Dict[str, Any]] = []
    try:
        tables = page.extract_tables()
    except Exception:
        tables = []

    if not tables:
        return events

    for tbl in tables:
        if not tbl or len(tbl) <= 1:
            continue

        for ri, row in enumerate(tbl):
            cells = [
                _clean(c if isinstance(c, str) else ("" if c is None else str(c)))
                for c in row
            ]
            joined = " | ".join([c for c in cells if c])
            if not joined:
                continue

            # skip obvious headers
            if ri == 0 and any(h.lower() in joined.lower() for h in HEADER_HINTS):
                continue

            if not is_deadline_candidate(joined):
                continue

            for d in _find_date_strings(joined):
                events.append({
                    "source": "table",
                    "raw": joined,
                    "date_str": d,
                    "title": title_from_row(joined),
                    "type": type_from_row(joined),
                })

            # if looks_like_task_row(joined):
            #     for d in _find_date_strings(joined):
            #         events.append({
            #             "source": "table",
            #             "raw": joined,
            #             "date_str": d,
            #             "title": title_from_row(joined),
            #             "type": type_from_row(joined),
            #         })
            # else:
            #     ds = _find_date_strings(joined)
            #     if ds:
            #         if any(k in joined.lower() for k in TASK_KEYWORDS):
            #             for d in ds:
            #                 events.append({
            #                     "source": "table",
            #                     "raw": joined,
            #                     "date_str": d,
            #                     "title": title_from_row(joined),
            #                     "type": type_from_row(joined),
            #                 })
    return events


def extract_from_text(page_text: str) -> List[Dict[str, Any]]:
    events: List[Dict[str, Any]] = []
    for line in page_text.splitlines():
        s = _clean(line)
        if not s:
            continue

        low = s.lower()
        if "midterm" in low and len(_find_date_strings(s)) >= 2:
            for i, d in enumerate(_find_date_strings(s), start=1):
                events.append({
                    "source": "text",
                    "raw": s,
                    "date_str": d,
                    "title": f"Midterm {i}",
                    "type": "Exam",
                })
            if "final" in low:
                for d in _find_date_strings(s)[-1:]:
                    events.append({
                        "source": "text",
                        "raw": s,
                        "date_str": d,
                        "title": "Final Exam",
                        "type": "Exam",
                    })
            continue

        if "final" in low and _find_date_strings(s):
            for d in _find_date_strings(s):
                events.append({
                    "source": "text",
                    "raw": s,
                    "date_str": d,
                    "title": "Final Exam",
                    "type": "Final",
                })
            continue

        if not is_deadline_candidate(s):
            continue

        for d in _find_date_strings(s):
            events.append({
                "source": "text",
                "raw": s,
                "date_str": d,
                "title": title_from_row(s),
                "type": type_from_row(s),
            })

        # if looks_like_task_row(s):
        #     for d in _find_date_strings(s):
        #         events.append({
        #             "source": "text",
        #             "raw": s,
        #             "date_str": d,
        #             "title": title_from_row(s),
        #             "type": type_from_row(s),
        #         })
    return events


def _canon(s: str) -> str:
    s = (s or "").lower()
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    # s = s.replace("quiz ", "quiz ").replace("exam ", "exam ").replace("assignment ", "assignment ")
    return s


def dedupe_events(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    seen = set()
    out = []
    for e in items:
        k = (_canon(e.get("title", "")), e.get("date"))
        #k = (e.get("title", "").lower(), e.get("date"))
        if k in seen:
            continue
        seen.add(k)
        out.append(e)
    return out


def _extract_course_meta(full_text: str, filename: str = "") -> tuple[Optional[str], Optional[str]]:
    def _clean(s): return re.sub(r"\s+", " ", (s or "")).strip()

    lines = [l for l in (full_text or "").splitlines() if _clean(l)]
    maybe_code = None
    title = None

    m = re.search(r"\b([A-Z]{2,5})\s?-?\s?(\d{2,4})(?:\.\d+)?\b", full_text or "")
    if m:
        maybe_code = f"{m.group(1)} {m.group(2)}".strip()

    if not maybe_code and filename:
        fm = re.search(r"\b([A-Z]{2,5})[_\s-]?(\d{2,4})\b", filename)
        if fm:
            maybe_code = f"{fm.group(1)} {fm.group(2)}"

    if maybe_code:
        idx = next((i for i, ln in enumerate(lines)
                    if re.search(re.escape(maybe_code).replace(" ", r"\s*"), ln)), None)
        if idx is not None:
            m2 = re.search(re.escape(maybe_code).replace(" ", r"\s*") + r"\s*[:\-]\s*(.+)$", lines[idx])
            if m2:
                title = _clean(m2.group(1))
            if not title:
                neighbor = " ".join(_clean(x) for x in lines[max(0, idx-1): idx+3])
                cand = re.search(r"([A-Z][A-Za-z0-9 ,:&'\-]{8,})", neighbor)
                if cand:
                    title = _clean(cand.group(1))

    if not title:
        for i in range(min(30, len(lines))):
            L = lines[i].strip()
            if len(L) > 12 and (L.isupper() or sum(c.isupper() for c in L) > len(L) * 0.6):
                if not (maybe_code and re.search(re.escape(maybe_code).replace(" ", r"\s*"), L)):
                    title = _clean(L)
                    break

    return title, maybe_code


def parse_pdf(pdf_bytes: bytes, filename: str = "") -> Dict[str, Any]:
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        full_text_chunks = []
        raw_events: List[Dict[str, Any]] = []
        for pageno, page in enumerate(pdf.pages, start=1):
            try:
                pt = page.extract_text() or ""
            except Exception:
                pt = ""
            full_text_chunks.append(pt)

            # tables first
            raw_events.extend(extract_from_table_rows(page))
            # lines fallback
            raw_events.extend(extract_from_text(pt))

        full_text = "\n".join(full_text_chunks)
        term, year = guess_term_year(full_text + "\n" + filename)

        events: List[Dict[str, Any]] = []
        for e in raw_events:
            d_iso = normalize_date(e["date_str"], term, year)
            if not d_iso:
                continue

            times = _find_times(e.get("raw", ""))
            time_str = None
            start_time = None
            end_time = None
            if times:
                time_str = " ".join(times)
                if "begins" in e.get("raw", "").lower() and "ends" in e.get("raw", "").lower() and len(times) >= 2:
                    start_time, end_time = times[0], times[1]
                else:
                    start_time = times[0]

            events.append({
                "title": e["title"],
                "type": e.get("type") or detect_type(e["title"]),
                "date": d_iso,
                "time": time_str,
                "start_time": start_time,
                "end_time": end_time,
                "source": e.get("source"),
                "raw": e.get("raw"),
            })

        events = dedupe_events(sorted(events, key=lambda x: (x["date"], x["title"].lower())))

        class_name = None
        class_code_num = None

        m = re.search(r"\b([A-Z]{2,4})\s?-?\s?(\d{2,4})\b", full_text)
        if m:
            class_code_num = f"{m.group(1)} {m.group(2)}".strip()
        m2 = re.search(r"\bPSYC\s?2012.*|PLAN\s?363.*|ASTR\s?100.*|PHIL\s?160.*", full_text)
        if m2:
            class_name = _clean(m2.group(0))

        class_title, class_code_num = _extract_course_meta(full_text, filename)

        return {
            "class_name": class_title,
            "class_code_num": class_code_num,
            "term": term,
            "year": year,
            "events": events,
        }
