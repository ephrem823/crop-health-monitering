export interface EnhancedTreatment {
  amharic: string;
  english: string;
  oromoo: string;
  traditional: string;
  organic: string;
  prevention: string;
}

export interface DiagnosisResult {
  crop: string;
  disease: string;
  confidence: number;
  treatment: string;
  symptom_summary?: string | null;
  enhanced_treatment?: EnhancedTreatment | null;
  heatmap?: string | null;
  status: 'healthy' | 'diseased' | 'unknown';
  previewUrl?: string;
}

export interface HistoryItem {
  id: number;
  crop_name: string;
  disease_name: string;
  confidence: number;
  timestamp: string;
}

export interface HealthStatus {
  status: string;
  model_loaded: boolean;
  engine?: string;
}
