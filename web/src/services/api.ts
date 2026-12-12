import type { EnhancedTreatment, HealthStatus, HistoryItem } from '../types/diagnosis';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? '';
const HISTORY_STORAGE_KEY = 'ethiocrop_scan_history_v1';

export interface PredictResponse {
  class: string;
  crop?: string;
  disease?: string;
  confidence: number;
  treatment: string;
  symptom_summary?: string | null;
  heatmap?: string | null;
  enhanced_treatment?: EnhancedTreatment | null;
}

function readLocalHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalHistory(items: HistoryItem[]): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}

function saveScanToLocalHistory(crop: string, disease: string, confidence: number): void {
  if (!crop || crop === 'Unknown') return;
  const existing = readLocalHistory();
  const nextItem: HistoryItem = {
    id: Date.now(),
    crop_name: crop,
    disease_name: disease || 'Healthy',
    confidence,
    timestamp: new Date().toISOString(),
  };
  writeLocalHistory([nextItem, ...existing]);
}

async function blobToCompressedBase64(
  imageFile: Blob,
): Promise<{ imageBase64: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(imageFile);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image.'));
      el.src = objectUrl;
    });

    const maxSide = 1024;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      return {
        imageBase64: dataUrl.split(',')[1] ?? '',
        mimeType: 'image/jpeg',
      };
    }
  } catch {
    // Fall back to raw FileReader encoding below
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] ?? '';
      resolve({
        imageBase64: base64,
        mimeType: imageFile.type || 'image/jpeg',
      });
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(imageFile);
  });
}

export async function predictDisease(imageFile: Blob): Promise<PredictResponse> {
  const { imageBase64, mimeType } = await blobToCompressedBase64(imageFile);

  const response = await fetch(`${API_BASE}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    const detail = errBody?.detail || `Upload failed (${response.status})`;
    throw new Error(detail);
  }

  const data: PredictResponse = await response.json();
  if (data.class && data.class !== 'Unknown') {
    const sep = data.class.includes('___') ? '___' : '_';
    const parts = data.class.split(sep);
    const crop = data.crop || parts[0];
    const disease = data.disease || parts.slice(1).join(' ').replace(/_/g, ' ').trim();
    saveScanToLocalHistory(crop, disease, data.confidence);
  }

  return data;
}

export async function checkHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return res.json();
}

export async function getHistory(limit = 50): Promise<{ history: HistoryItem[] }> {
  const localItems = readLocalHistory();
  try {
    const res = await fetch(`${API_BASE}/api/history?limit=${limit}`);
    if (!res.ok) return { history: localItems.slice(0, limit) };
    const data = await res.json();
    if (data.storage === 'client' || !Array.isArray(data.history)) {
      return { history: localItems.slice(0, limit) };
    }
    return { history: data.history.length > 0 ? data.history : localItems.slice(0, limit) };
  } catch {
    return { history: localItems.slice(0, limit) };
  }
}

export async function searchHistory(query: string): Promise<{ results: HistoryItem[] }> {
  const normalized = query.trim().toLowerCase();
  const localMatches = readLocalHistory().filter(
    (item) =>
      item.crop_name.toLowerCase().includes(normalized) ||
      item.disease_name.toLowerCase().includes(normalized),
  );

  try {
    const res = await fetch(`${API_BASE}/api/search?query=${encodeURIComponent(query)}`);
    if (!res.ok) return { results: localMatches };
    const data = await res.json();
    if (data.storage === 'client' || !Array.isArray(data.results)) {
      return { results: localMatches };
    }
    return { results: data.results.length > 0 ? data.results : localMatches };
  } catch {
    return { results: localMatches };
  }
}

export async function clearHistory(): Promise<{ message: string; deleted: number }> {
  writeLocalHistory([]);
  try {
    const res = await fetch(`${API_BASE}/api/history`, { method: 'DELETE' });
    if (res.ok) return res.json();
  } catch {
    // Local storage already cleared
  }
  return { message: 'History cleared', deleted: 0 };
}
