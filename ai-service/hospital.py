import re

# name: (pattern, accepted units, critical low, critical high). Adult demo limits.
LABS = {
    "Hemoglobin": (r"ha?emoglobin", r"g/dl", 7, 20),
    "Potassium": (r"potassium", r"mmol/l|meq/l", 2.5, 6.5),
    "Sodium": (r"sodium", r"mmol/l|meq/l", 120, 160),
    "Glucose": (r"(?:glucose|blood sugar)", r"mg/dl", 50, 400),
    "Creatinine": (r"creatinine", r"mg/dl", None, 4),
    "Platelets": (r"platelets?(?: count)?", r"/\s?[uµμ]l|/cumm|/mm3", 20000, 1000000),
}
DEPARTMENTS = {
    "Cardiology": r"chest pain|cardiac|heart|ecg|hypertension",
    "Laboratory": r"lab report|test result|h(?:a)?emoglobin|creatinine|blood sample",
    "Billing / Insurance": r"invoice|bill|payment|insurance|claim|tpa",
    "Pharmacy": r"medicine|prescription|tablet|batch|pharmacy",
    "Orthopaedics": r"fracture|joint|knee|back pain",
}
CLAIM = {
    "Policy number": r"policy\s*(?:no|number|#)",
    "Patient name": r"patient\s*name",
    "Hospital bill": r"\bbill\b|invoice",
    "Discharge summary": r"discharge summary",
    "Diagnosis": r"diagnosis",
    "ID proof": r"id proof|aadhaar|identity",
}
DATE = r"(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})"


def iso(d):
    if not d or d[4:5] == "-":
        return d
    day, month, year = re.split(r"[/-]", d)
    return f"{year}-{int(month):02d}-{int(day):02d}"


def first(pattern, text):
    m = re.search(pattern, text, re.I)
    return m.group(1).strip() if m else None


def labs(text):
    out = []
    for name, (pat, unit, low, high) in LABS.items():
        rx = rf"\b{pat}\b\s*[:\-]?\s*([\d,]+(?:\.\d+)?)\s*({unit})(?:[ \t]*[\(\[]?[ \t]*(?:ref\w*[ \t]*:?[ \t]*)?(\d+(?:\.\d+)?)[ \t]*(?:-|–|to)[ \t]*(\d+(?:\.\d+)?)(?![\d.]|[-/]\d))?"
        for m in re.finditer(rx, text, re.I):
            value = float(m.group(1).replace(",", ""))
            ref_low, ref_high = m.group(3), m.group(4)
            status = None
            if (low is not None and value < low) or (high is not None and value > high):
                status = "CRITICAL"
            elif ref_low and not float(ref_low) <= value <= float(ref_high):
                status = "ABNORMAL"
            out.append({"test": name, "value": value, "unit": m.group(2),
                        "range": f"{ref_low}-{ref_high}" if ref_low else None, "status": status or "NOT FLAGGED"})
    return out


def analyze(text):
    name = first(r"(?:patient\s*name|patient|name)\s*:\s*([A-Za-z .]+)", text)
    route = [d for d, p in DEPARTMENTS.items() if re.search(rf"\b(?:{p})\b", text, re.I)]
    appointment = None
    if re.search(r"appointment|consultation", text, re.I):
        appointment = {"patient": name, "doctor": doctor.group() if (doctor := re.search(r"\bDr\.? [A-Z][a-z]+(?: [A-Z][a-z]+)?", text)) else None,
                       "date": iso(first(rf"(?:appointment|consultation|visit)[^\n]{{0,60}}?{DATE}", text))}
    claim = None
    if re.search(r"\bclaim\b|insurance|\btpa\b", text, re.I):
        claim = {k: bool(re.search(p, text, re.I)) for k, p in CLAIM.items()}
    follow = iso(first(rf"(?:follow[- ]?up|review)[^\n]{{0,60}}?{DATE}", text))
    discharge = None
    if re.search(r"discharge", text, re.I):
        discharge = {"diagnosis": first(r"diagnosis\s*:\s*([^\n]+)", text),
                     "medicines": first(r"(?:medications?|medicines?)(?: on discharge| advised)?\s*:\s*([^\n]+)", text),
                     "followUp": follow}
    return {"patient": name, "labs": labs(text), "departments": route or ["General Enquiry"],
            "appointment": appointment, "claim": claim, "discharge": discharge,
            "followUp": {"patient": name, "date": follow} if follow else None}
