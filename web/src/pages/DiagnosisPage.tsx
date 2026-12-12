import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ImagePlus,
  Lightbulb,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react';
import ResultsDisplay from '../components/ResultsDisplay';
import { predictDisease } from '../services/api';
import type { DiagnosisResult } from '../types/diagnosis';

const TIPS = [
  'Shoot in natural daylight and avoid dark shadows over the leaf.',
  'Center a single leaf so spots or color changes fill most of the frame.',
  'Hold steady for a second so the leaf surface is sharp and in focus.',
  'Show both healthy tissue and affected spots if possible.',
];

export default function DiagnosisPage() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      stopCameraStream();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      nativeCameraInputRef.current?.click();
      return;
    }

    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(mode);
      setCameraOpen(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      nativeCameraInputRef.current?.click();
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCameraStream();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Could not capture a photo from the camera.');
          return;
        }
        const capturedFile = new File([blob], 'camera-leaf.jpg', { type: 'image/jpeg' });
        void analyzeFile(capturedFile);
      },
      'image/jpeg',
      0.9,
    );
  };

  const analyzeFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('That image is larger than 10 MB. Please choose a smaller photo.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setResult(null);
    setError(null);
    setLoading(true);

    try {
      const response = await predictDisease(file);
      const sep = response.class.includes('___') ? '___' : '_';
      const parts = response.class.split(sep);
      const crop = response.crop || parts[0];
      const disease = response.disease || parts.slice(1).join(' ').replace(/_/g, ' ').trim();
      const isHealthy =
        disease.toLowerCase().includes('healthy') ||
        response.class.toLowerCase().includes('healthy');
      const isUnknown = response.class === 'Unknown';

      setResult({
        crop,
        disease,
        confidence: response.confidence,
        treatment: response.treatment,
        symptom_summary: response.symptom_summary,
        enhanced_treatment: response.enhanced_treatment,
        heatmap: response.heatmap,
        status: isUnknown ? 'unknown' : isHealthy ? 'healthy' : 'diseased',
        previewUrl: objectUrl,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not reach the analysis server. Please check that the backend is running.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void analyzeFile(file);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void analyzeFile(file);
    }
  };

  const reset = () => {
    stopCameraStream();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  if (result) {
    return <ResultsDisplay result={result} onReset={reset} />;
  }

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <h1>Scan a Crop Leaf</h1>
          <p>Upload an image or take a photo in daylight to check your crop.</p>
        </div>
      </div>

      <div className="container diagnosis-layout">
        <section className="card upload-card" aria-label="Leaf image upload and camera">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
          />
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handleFileChange}
          />

          {error && (
            <div className="error-banner" role="alert">
              <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div>
                <strong>Unable to complete scan</strong>
                <div>{error}</div>
              </div>
            </div>
          )}

          {cameraOpen ? (
            <>
              <div className="preview-stage">
                <video ref={videoRef} autoPlay playsInline muted />
                <button
                  type="button"
                  className="preview-clear-btn"
                  onClick={stopCameraStream}
                  aria-label="Close camera"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="camera-controls">
                <button type="button" className="btn btn-primary" onClick={captureFromCamera}>
                  <Camera size={18} aria-hidden="true" />
                  <span>Capture Photo</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    void startCamera(facingMode === 'environment' ? 'user' : 'environment')
                  }
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Switch Camera</span>
                </button>
              </div>
            </>
          ) : previewUrl ? (
            <div className="preview-stage">
              <img src={previewUrl} alt="Selected crop leaf preview" />
              {loading && (
                <div className="analyzing-overlay" role="status" aria-live="polite">
                  <div className="analyzing-card">
                    <div className="spinner" aria-hidden="true" />
                    <strong style={{ display: 'block', marginBottom: 4 }}>
                      Checking your leaf photo...
                    </strong>
                    <span style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                      Identifying symptoms and preparing treatment advice
                    </span>
                  </div>
                </div>
              )}
              {!loading && (
                <button
                  type="button"
                  className="preview-clear-btn"
                  onClick={reset}
                  aria-label="Remove selected image"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          ) : (
            <div
              className={`dropzone ${isDragging ? 'drag-active' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Upload leaf photo by clicking or dragging an image here"
            >
              <div className="dropzone-icon" aria-hidden="true">
                <UploadCloud size={28} />
              </div>
              <p className="dropzone-title">Drop a leaf photo here, or click to browse</p>
              <p className="dropzone-sub">Works with photos from your phone, tablet, or computer</p>
              <span className="dropzone-hint">JPG, PNG, or WebP · Up to 10 MB</span>
            </div>
          )}

          {!loading && !cameraOpen && (
            <div className="upload-actions">
              <button type="button" className="btn btn-primary" onClick={() => void startCamera()}>
                <Camera size={18} aria-hidden="true" />
                <span>Take Photo</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus size={18} aria-hidden="true" />
                <span>Choose Image</span>
              </button>
            </div>
          )}
        </section>

        <aside className="card tips-card">
          <div className="tips-header">
            <Lightbulb size={18} color="#b54708" aria-hidden="true" />
            <span>Tips for a clear photo</span>
          </div>

          <ul className="tips-list">
            {TIPS.map((tip) => (
              <li key={tip}>
                <span className="tip-bullet" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
