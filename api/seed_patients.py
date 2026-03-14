"""Seed synthetic hospital patient data into the database."""
import json
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, init_db, Patient

PATIENTS = [
    {
        "patient_id": "PAT-001",
        "name": "Arjun Sharma",
        "gender": "Male",
        "age": 58,
        "blood_type": "B+",
        "allergies": ["Penicillin", "Sulfonamides"],
        "chronic_diseases": ["Type 2 Diabetes", "Hypertension"],
        "current_medications": ["Metformin 500mg", "Amlodipine 5mg", "Aspirin 75mg"],
        "previous_reports": [
            {"date": "2024-11-12", "summary": "CBC: Mild anaemia (Hb 10.8). Blood sugar HbA1c 7.9% — poorly controlled."},
            {"date": "2025-01-05", "summary": "ECG: Sinus tachycardia. No ST changes. Chest X-ray normal."}
        ],
        "flags": [
            "ALLERGY: Penicillin — risk of anaphylaxis. Avoid all beta-lactam antibiotics.",
            "ALLERGY: Sulfonamides — avoid co-trimoxazole.",
            "DIABETES: HbA1c poorly controlled. Peri-operative glucose management mandatory.",
            "HYPERTENSION: Monitor BP closely during anaesthesia. Risk of intraoperative hypotension."
        ]
    },
    {
        "patient_id": "PAT-002",
        "name": "Meera Nair",
        "gender": "Female",
        "age": 34,
        "blood_type": "O+",
        "allergies": ["Latex"],
        "chronic_diseases": ["Asthma"],
        "current_medications": ["Salbutamol inhaler PRN", "Budesonide inhaler 200mcg BD"],
        "previous_reports": [
            {"date": "2025-02-10", "summary": "Spirometry: Mild obstructive pattern. FEV1/FVC 0.68."}
        ],
        "flags": [
            "ALLERGY: Latex — use latex-free gloves and equipment in all procedures.",
            "ASTHMA: Risk of bronchospasm under general anaesthesia. Pre-op bronchodilator required.",
            "NOTE: NSAIDs may trigger asthma exacerbation. Use paracetamol for post-op analgesia."
        ]
    },
    {
        "patient_id": "PAT-003",
        "name": "Rajesh Kumar",
        "gender": "Male",
        "age": 72,
        "blood_type": "A+",
        "allergies": ["Iodine", "Contrast dye"],
        "chronic_diseases": ["Chronic Kidney Disease Stage 3", "Atrial Fibrillation", "Hypothyroidism"],
        "current_medications": ["Warfarin 5mg OD", "Levothyroxine 100mcg OD", "Bisoprolol 2.5mg OD"],
        "previous_reports": [
            {"date": "2024-10-20", "summary": "eGFR 42 ml/min/1.73m². Creatinine 1.8 mg/dL. Moderate CKD."},
            {"date": "2025-01-15", "summary": "Echo: EF 50%, mild MR. AF rate-controlled on bisoprolol."},
            {"date": "2025-03-01", "summary": "INR 2.6 — therapeutic. Warfarin dose maintained."}
        ],
        "flags": [
            "ANTICOAGULATION: On Warfarin — INR must be checked pre-op. Bridge therapy may be needed.",
            "ALLERGY: Iodine/Contrast dye — avoid iodine-based antiseptics and IV contrast.",
            "CKD: eGFR 42 — dose-adjust all renally cleared drugs. Avoid NSAIDs and nephrotoxic agents.",
            "ATRIAL FIBRILLATION: High stroke risk (CHA2DS2-VASc ≥4). Do not abruptly stop anticoagulation.",
            "HYPOTHYROIDISM: Ensure levothyroxine continued peri-operatively."
        ]
    },
    {
        "patient_id": "PAT-004",
        "name": "Priya Venkatesh",
        "gender": "Female",
        "age": 27,
        "blood_type": "AB-",
        "allergies": [],
        "chronic_diseases": ["Sickle Cell Disease"],
        "current_medications": ["Folic Acid 5mg OD", "Hydroxyurea 500mg OD"],
        "previous_reports": [
            {"date": "2025-02-20", "summary": "Hb 8.2 g/dL, HbS 72%. No acute crisis. Spleen not palpable (autosplenectomy)."}
        ],
        "flags": [
            "SICKLE CELL: High risk of vaso-occlusive crisis during surgery. Avoid hypoxia, hypothermia, dehydration.",
            "TRANSFUSION: Target Hb ≥10 g/dL before elective surgery. Sickle cell exchange transfusion may be needed.",
            "ANAESTHESIA: Regional anaesthesia preferred. Maintain warm, well-hydrated state.",
            "RARE BLOOD TYPE: AB negative — ensure cross-matched blood available pre-op."
        ]
    },
    {
        "patient_id": "PAT-005",
        "name": "Suresh Pillai",
        "gender": "Male",
        "age": 65,
        "blood_type": "O-",
        "allergies": ["Aspirin", "NSAIDs"],
        "chronic_diseases": ["COPD", "Peptic Ulcer Disease", "Osteoarthritis"],
        "current_medications": ["Tiotropium inhaler 18mcg OD", "Omeprazole 20mg OD", "Salbutamol PRN"],
        "previous_reports": [
            {"date": "2024-12-05", "summary": "Spirometry: FEV1 48% predicted — severe COPD (GOLD Stage III)."},
            {"date": "2025-01-28", "summary": "Upper GI endoscopy: Healed duodenal ulcer. H. pylori negative."}
        ],
        "flags": [
            "ALLERGY: Aspirin and all NSAIDs — risk of GI bleed and bronchoconstriction.",
            "COPD (SEVERE): High anaesthetic risk. Optimise pulmonary function pre-op. Post-op respiratory support may be needed.",
            "PEPTIC ULCER: Avoid corticosteroids and NSAIDs. Continue PPI peri-operatively.",
            "UNIVERSAL DONOR: O-negative blood — coordinate blood bank for peri-operative needs."
        ]
    },
    {
        "patient_id": "PAT-006",
        "name": "Kavitha Rajan",
        "gender": "Female",
        "age": 45,
        "blood_type": "B-",
        "allergies": ["Codeine"],
        "chronic_diseases": ["Epilepsy", "Depression"],
        "current_medications": ["Sodium Valproate 500mg BD", "Sertraline 50mg OD"],
        "previous_reports": [
            {"date": "2025-01-10", "summary": "EEG: Generalised epileptiform discharges. Last seizure 6 months ago."},
            {"date": "2025-02-15", "summary": "Psychiatric review: Stable on sertraline. No suicidal ideation."}
        ],
        "flags": [
            "ALLERGY: Codeine — risk of excessive sedation (ultra-rapid metaboliser suspected).",
            "EPILEPSY: Do not abruptly stop valproate peri-operatively. Oral to IV switch if NBM.",
            "DRUG INTERACTION: Valproate inhibits platelet aggregation — monitor bleeding time.",
            "ANTIDEPRESSANT: Sertraline — risk of serotonin syndrome with tramadol and pethidine. Avoid."
        ]
    },
    {
        "patient_id": "PAT-007",
        "name": "Anand Krishnan",
        "gender": "Male",
        "age": 51,
        "blood_type": "A-",
        "allergies": ["Ciprofloxacin"],
        "chronic_diseases": ["HIV (on ART)", "Hepatitis B (chronic carrier)"],
        "current_medications": ["Tenofovir/Emtricitabine/Efavirenz (single tablet)"],
        "previous_reports": [
            {"date": "2025-01-20", "summary": "CD4 count 540 cells/μL. HIV viral load undetectable. Liver function mildly elevated (ALT 62 U/L)."}
        ],
        "flags": [
            "ALLERGY: Ciprofloxacin — avoid fluoroquinolones.",
            "HIV: Ensure ART continued without interruption peri-operatively.",
            "HEPATITIS B: Infectious — follow universal precautions. Liver function must be assessed before hepatotoxic drugs.",
            "DRUG INTERACTIONS: Efavirenz is a CYP3A4 inducer — may reduce efficacy of many anaesthetic agents. Consult clinical pharmacist."
        ]
    },
    {
        "patient_id": "PAT-008",
        "name": "Deepa Subramaniam",
        "gender": "Female",
        "age": 38,
        "blood_type": "O+",
        "allergies": [],
        "chronic_diseases": ["Systemic Lupus Erythematosus (SLE)", "Antiphospholipid Syndrome"],
        "current_medications": ["Hydroxychloroquine 200mg OD", "Prednisolone 10mg OD", "Warfarin 3mg OD"],
        "previous_reports": [
            {"date": "2025-02-01", "summary": "Anti-dsDNA positive. C3/C4 low. INR 2.4. No active nephritis."}
        ],
        "flags": [
            "ANTIPHOSPHOLIPID SYNDROME: Very high thrombosis risk. Do NOT stop anticoagulation without haematology review.",
            "STEROID DEPENDENT: On long-term prednisolone — adrenal insufficiency risk. Give hydrocortisone stress dose peri-op.",
            "SLE FLARE RISK: Surgical stress may trigger flare. Rheumatology review recommended pre-op.",
            "ANTICOAGULATION: On Warfarin — check INR and plan bridging therapy."
        ]
    },
    {
        "patient_id": "PAT-009",
        "name": "Mohammed Farooq",
        "gender": "Male",
        "age": 62,
        "blood_type": "B+",
        "allergies": ["Morphine"],
        "chronic_diseases": ["Coronary Artery Disease (post-CABG)", "Type 2 Diabetes", "Chronic Heart Failure (EF 35%)"],
        "current_medications": ["Metoprolol 50mg BD", "Atorvastatin 80mg OD", "Ramipril 5mg OD", "Clopidogrel 75mg OD", "Insulin Glargine 20 units nocte"],
        "previous_reports": [
            {"date": "2024-09-10", "summary": "Stress ECHO: No new wall motion abnormality. CABG grafts patent."},
            {"date": "2025-01-05", "summary": "Echo: EF 35%, dilated LV. NYHA Class II. BNP 450 pg/mL."},
            {"date": "2025-03-01", "summary": "HbA1c 8.2%. Fasting glucose 138 mg/dL — suboptimal control."}
        ],
        "flags": [
            "ALLERGY: Morphine — use fentanyl or oxycodone for opioid analgesia.",
            "CARDIAC: EF 35% — high cardiac surgical risk. Cardiology clearance mandatory.",
            "ANTIPLATELET: On clopidogrel post-CABG — do NOT stop without cardiology review (risk of stent thrombosis).",
            "BETA BLOCKER: Continue metoprolol peri-operatively. Abrupt cessation causes rebound tachycardia.",
            "DIABETES: Insulin-dependent. Strict peri-operative glucose monitoring (target 6–10 mmol/L).",
            "RAMIPRIL: Consider holding on morning of surgery due to risk of refractory hypotension."
        ]
    },
    {
        "patient_id": "PAT-010",
        "name": "Lakshmi Devi",
        "gender": "Female",
        "age": 70,
        "blood_type": "A+",
        "allergies": ["Penicillin", "Cephalosporins"],
        "chronic_diseases": ["Osteoporosis", "Hypertension", "Mild Cognitive Impairment"],
        "current_medications": ["Alendronate 70mg weekly", "Calcium + Vit D supplement", "Losartan 50mg OD"],
        "previous_reports": [
            {"date": "2024-11-20", "summary": "DEXA scan: T-score -3.1 lumbar spine. High fracture risk."},
            {"date": "2025-02-10", "summary": "MMSE 24/30 — mild impairment. No delirium at baseline."}
        ],
        "flags": [
            "ALLERGY: Penicillin AND Cephalosporins — avoid all beta-lactam antibiotics including cefazolin surgical prophylaxis. Use clindamycin or vancomycin.",
            "OSTEOPOROSIS: Severe — fracture risk from positioning. Careful padding and positioning essential.",
            "COGNITIVE IMPAIRMENT: High risk of post-operative delirium. Avoid anticholinergic drugs, benzodiazepines, and excessive opioids.",
            "BISPHOSPHONATE: Long-term alendronate — risk of osteonecrosis of jaw with dental/maxillofacial procedures."
        ]
    },
    {
        "patient_id": "PAT-011",
        "name": "Vikram Reddy",
        "gender": "Male",
        "age": 29,
        "blood_type": "O+",
        "allergies": [],
        "chronic_diseases": ["Haemophilia A (severe, Factor VIII <1%)"],
        "current_medications": ["Factor VIII concentrate (on-demand)"],
        "previous_reports": [
            {"date": "2025-01-30", "summary": "Factor VIII level: 0.8%. No inhibitors detected. Haematology follow-up active."}
        ],
        "flags": [
            "HAEMOPHILIA A (SEVERE): Any surgical procedure requires haematology co-management.",
            "FACTOR VIII: Must be replaced to ≥80% pre-op for major surgery, ≥50% for minor procedures.",
            "AVOID: IM injections, NSAIDs, aspirin. Use subcutaneous route only.",
            "BLEEDING RISK: Ensure blood products (FFP, cryoprecipitate) available in theatre."
        ]
    },
    {
        "patient_id": "PAT-012",
        "name": "Sunita Agarwal",
        "gender": "Female",
        "age": 55,
        "blood_type": "AB+",
        "allergies": ["Metronidazole"],
        "chronic_diseases": ["Breast Cancer (post-mastectomy, on adjuvant therapy)", "Lymphoedema (left arm)"],
        "current_medications": ["Tamoxifen 20mg OD", "Letrozole 2.5mg OD"],
        "previous_reports": [
            {"date": "2024-12-01", "summary": "Oncology review: No evidence of recurrence. CA 15-3 within normal limits."},
            {"date": "2025-02-05", "summary": "Lymphoscintigraphy: Moderate lymphoedema left upper limb."}
        ],
        "flags": [
            "ALLERGY: Metronidazole — avoid in pre-op bowel prep protocols.",
            "LYMPHOEDEMA: NO BP measurements, IV cannulation, or blood draws in LEFT ARM.",
            "TAMOXIFEN: Increased thrombosis risk — assess VTE prophylaxis carefully.",
            "ONCOLOGY: Coordinate with oncologist before any surgical intervention."
        ]
    },
    {
        "patient_id": "PAT-013",
        "name": "Ganesh Iyer",
        "gender": "Male",
        "age": 44,
        "blood_type": "B+",
        "allergies": ["Sulfonamides", "Furosemide"],
        "chronic_diseases": ["End Stage Renal Disease (on haemodialysis)", "Secondary Hypertension"],
        "current_medications": ["Calcium carbonate 500mg TDS", "Erythropoietin 4000 IU 3x/week", "Amlodipine 10mg OD"],
        "previous_reports": [
            {"date": "2025-02-15", "summary": "Pre-dialysis K+ 6.1 mEq/L — hyperkalaemia. eGFR <5 ml/min. Hb 9.1 g/dL."}
        ],
        "flags": [
            "ALLERGY: Sulfonamides and Furosemide (loop diuretic).",
            "ESRD ON HD: Dialysis session required day before elective surgery to optimise electrolytes and fluid balance.",
            "HYPERKALAEMIA RISK: K+ may rise with succinylcholine — use rocuronium for rapid sequence intubation.",
            "ANAEMIA: Pre-op Hb 9.1 — assess need for transfusion based on procedure.",
            "DRUG DOSING: All renally excreted drugs require dose adjustment. Avoid nephrotoxins entirely."
        ]
    },
    {
        "patient_id": "PAT-014",
        "name": "Rekha Nambiar",
        "gender": "Female",
        "age": 31,
        "blood_type": "A+",
        "allergies": [],
        "chronic_diseases": ["Pregnancy (32 weeks gestation)", "Gestational Diabetes"],
        "current_medications": ["Folic Acid 5mg OD", "Ferrous Sulphate 200mg OD", "Insulin Aspart (sliding scale)"],
        "previous_reports": [
            {"date": "2025-03-05", "summary": "Obstetric scan: Foetal growth appropriate. Placenta posterior. No praevia. AFI normal."},
            {"date": "2025-03-08", "summary": "Fasting glucose 108 mg/dL. 1hr post-prandial 178 mg/dL. GDM poorly controlled."}
        ],
        "flags": [
            "PREGNANCY 32 WEEKS: Foetal wellbeing must be monitored during any procedure. Obstetrics team on standby.",
            "LEFT LATERAL TILT: Required during any procedure to prevent aortocaval compression.",
            "GESTATIONAL DIABETES: Insulin-controlled. Strict glucose monitoring peri-operatively.",
            "DRUG SAFETY: Avoid tetracyclines, fluoroquinolones, ACE inhibitors, NSAIDs (risk of premature ductus closure in 3rd trimester).",
            "RADIATION: Avoid X-ray/CT unless absolutely essential. Use ultrasound/MRI."
        ]
    },
    {
        "patient_id": "PAT-015",
        "name": "Harish Menon",
        "gender": "Male",
        "age": 48,
        "blood_type": "O+",
        "allergies": ["Heparin (HIT)"],
        "chronic_diseases": ["Heparin-Induced Thrombocytopaenia (HIT)", "Deep Vein Thrombosis (DVT)", "Obesity (BMI 38)"],
        "current_medications": ["Rivaroxaban 20mg OD", "Compression stockings"],
        "previous_reports": [
            {"date": "2025-01-12", "summary": "Doppler: Partially resolved left femoral DVT. Anti-PF4 antibody positive — HIT confirmed."},
            {"date": "2025-02-20", "summary": "BMI 38. FBC: Platelets 142 (recovering). Rivaroxaban therapeutic."}
        ],
        "flags": [
            "HIT (HEPARIN-INDUCED THROMBOCYTOPAENIA): ABSOLUTE CONTRAINDICATION to all heparin products including LMWH and heparin flushes.",
            "DVT: Active. Use argatroban or bivalirudin if anticoagulation needed intra-operatively.",
            "RIVAROXABAN: Hold 48 hours pre-op for major surgery. Bridging with argatroban if high thrombotic risk.",
            "OBESITY BMI 38: Anticipate difficult airway. Adjust drug doses by lean body weight. VTE risk very high.",
            "DO NOT USE: Unfractionated heparin, enoxaparin, dalteparin, fondaparinux — any heparin-containing product."
        ]
    }
]


def seed():
    init_db()
    db = SessionLocal()
    try:
        existing = db.query(Patient).count()
        if existing > 0:
            print(f"Database already has {existing} patients. Skipping seed.")
            return

        for p in PATIENTS:
            patient = Patient(
                patient_id=p["patient_id"],
                name=p["name"],
                gender=p["gender"],
                age=p["age"],
                blood_type=p["blood_type"],
                allergies=json.dumps(p["allergies"]),
                chronic_diseases=json.dumps(p["chronic_diseases"]),
                current_medications=json.dumps(p["current_medications"]),
                previous_reports=json.dumps(p["previous_reports"]),
                flags=json.dumps(p["flags"])
            )
            db.add(patient)

        db.commit()
        print(f"Seeded {len(PATIENTS)} patients successfully.")
    except Exception as e:
        db.rollback()
        print(f"Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
