# Machine Learning Service (Planned — Phase 5)

Type 2 Diabetes risk screening pipeline using:
- Public Pima Indians Diabetes dataset (no real patient records)
- Python + scikit-learn (`LogisticRegression`)
- Missing/invalid zero-value imputation & scaling inside a Pipeline
- Evaluation focusing on **recall**, alongside precision, F1-score, ROC-AUC, and confusion matrix
- Probability calibration and documented risk category validation
- Saved artifact served via FastAPI endpoint
