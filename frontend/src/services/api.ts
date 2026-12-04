/** Scientific evidence returned by the FastAPI backend. */

export interface CVResult {
  Strategy: string;
  Type: string;
  "Mean F1": number;
  "SD F1": number;
  "Mean Recall": number;
}

export interface ThresholdResult {
  Threshold: number;
  TN: number;
  FP: number;
  FN: number;
  TP: number;
  F1: number;
  Recall: number;
  Precision: number;
  "Flag Rate": number;
  "Total Cost": number;
}

export interface Evidence {
  model_sha256: string;
  dataset: string;
  model: string;
  split_counts: {
    train: number;
    validation: number;
    test: number;
  };
  cv_comparison: CVResult[];
  validation_brier: {
    Strategy: string;
    "Brier Score": number;
  }[];
  brier_skill_score: number;
  calibration: {
    Records: number;
    Mean_Probability: number;
    Observed_Rate: number;
  }[];
  threshold_report: ThresholdResult[];
  operating_threshold: number;
  maximum_flag_rate: number;
  test_scorecard: Record<string, number>;
  test_model_source: string;
  deployment_model_source: string;
  deployment_decision: string;
  clinical_use_allowed: boolean;
  conditions: string[];
}

/** Fetch a JSON response from the application API. */
export async function getEvidence(): Promise<Evidence> {
  const response = await fetch("/api/evidence");

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  const evidence: Evidence = await response.json();

  if (evidence.clinical_use_allowed !== false) {
    throw new Error("Unexpected deployment authorization.");
  }

  return evidence;
}
