import { useState } from 'react';
import {
  AlertCircle,
  Bug,
  Camera,
  CheckCircle2,
  HelpCircle,
  Info,
  Leaf,
  Printer,
} from 'lucide-react';
import type { DiagnosisResult, EnhancedTreatment } from '../types/diagnosis';

const hasValidEnhanced = (e?: EnhancedTreatment | null): e is EnhancedTreatment =>
  Boolean(e?.english) && !e?.amharic?.includes('ስህተት') && !e?.amharic?.includes('አልተዘጋጀም');

const TREATMENT_SECTIONS = [
  { key: 'english' as const, label: 'English', accent: '#15803d' },
  { key: 'amharic' as const, label: 'አማርኛ (Amharic)', accent: '#166534' },
  { key: 'oromoo' as const, label: 'Afaan Oromoo', accent: '#0f766e' },
  { key: 'traditional' as const, label: 'Traditional Care', accent: '#b45309' },
  { key: 'organic' as const, label: 'Organic Care', accent: '#15803d' },
  { key: 'prevention' as const, label: 'Prevention', accent: '#0369a1' },
];

interface ResultsDisplayProps {
  result: DiagnosisResult;
  onReset: () => void;
}

export default function ResultsDisplay({ result, onReset }: ResultsDisplayProps) {
  const [selectedSection, setSelectedSection] = useState<'all' | keyof EnhancedTreatment>('all');

  const isHealthy = result.status === 'healthy';
  const isUnknown = result.status === 'unknown';
  const enhanced = hasValidEnhanced(result.enhanced_treatment) ? result.enhanced_treatment : null;
  const confidencePct = Math.round(result.confidence * 100);

  const visibleSections =
    selectedSection === 'all'
      ? TREATMENT_SECTIONS
      : TREATMENT_SECTIONS.filter((section) => section.key === selectedSection);

  return (
    <div className="container results-wrapper">
      <div className={`status-banner ${result.status}`} role="status">
        {isUnknown ? (
          <HelpCircle size={26} aria-hidden="true" />
        ) : isHealthy ? (
          <CheckCircle2 size={26} aria-hidden="true" />
        ) : (
          <AlertCircle size={26} aria-hidden="true" />
        )}
        <div>
          <h2>
            {isUnknown
              ? 'Unclear Photo — Low Confidence'
              : isHealthy
                ? 'Leaf Looks Healthy'
                : 'Issue Detected'}
          </h2>
          <p>
            {isUnknown
              ? 'Try taking another photo in bright daylight with the leaf centered in the frame.'
              : isHealthy
                ? 'No signs of disease were found. Keep monitoring your crop regularly.'
                : 'Review the affected areas and follow the recommended care steps below.'}
          </p>
        </div>
      </div>

      <div className="results-grid">
        <div className="results-col">
          {!isUnknown && (
            <section className="card result-card">
              <span className="card-eyebrow">Crop &amp; Condition</span>
              <div className="condition-header">
                <div>
                  <h3 className="condition-crop">{result.crop}</h3>
                  <p className="condition-disease">{result.disease || 'Healthy'}</p>
                </div>
                <div
                  className={`condition-badge ${isHealthy ? 'healthy' : 'diseased'}`}
                  aria-hidden="true"
                >
                  {isHealthy ? <Leaf size={20} /> : <Bug size={20} />}
                </div>
              </div>
            </section>
          )}

          <section className="card result-card">
            <div className="confidence-row">
              <span className="card-eyebrow">Confidence Score</span>
              <strong
                className="confidence-value"
                style={{
                  color: confidencePct >= 75 ? 'var(--color-primary)' : 'var(--color-warning)',
                }}
              >
                {confidencePct}%
              </strong>
            </div>

            <div
              className="confidence-track"
              role="progressbar"
              aria-valuenow={confidencePct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Prediction confidence"
            >
              <div
                className="confidence-fill"
                style={{
                  width: `${confidencePct}%`,
                  backgroundColor:
                    confidencePct >= 75 ? 'var(--color-primary)' : 'var(--color-warning)',
                }}
              />
            </div>

            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
              {confidencePct >= 90
                ? 'High confidence reading.'
                : confidencePct >= 75
                  ? 'Good confidence reading.'
                  : 'Low confidence — retaking the photo is recommended.'}
            </p>
          </section>

          {(result.heatmap || result.previewUrl || result.symptom_summary) && (
            <section className="card result-card">
              <span className="card-eyebrow">
                {result.heatmap ? 'Where the Scan Focused' : 'Leaf Inspection'}
              </span>

              {(result.previewUrl || result.heatmap) && (
                <div className={`heatmap-grid ${result.previewUrl && result.heatmap ? 'two-up' : ''}`}>
                  {result.previewUrl && (
                    <figure className="heatmap-figure">
                      <img src={result.previewUrl} alt="Uploaded crop leaf" />
                      <figcaption className="heatmap-tag">Leaf Photo</figcaption>
                    </figure>
                  )}

                  {result.heatmap && (
                    <figure className="heatmap-figure">
                      <img src={result.heatmap} alt="Highlighted leaf symptom focus map" />
                      <figcaption className="heatmap-tag">Focus Map</figcaption>
                    </figure>
                  )}
                </div>
              )}

              {result.symptom_summary && (
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                  {result.symptom_summary}
                </p>
              )}

              {result.heatmap && (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                  Warmer red and orange areas show which parts of the leaf mattered most for this
                  result.
                </p>
              )}
            </section>
          )}
        </div>

        <div className="results-col">
          <section className="card result-card">
            <span className="card-eyebrow">Treatment &amp; Care Guide</span>

            {enhanced ? (
              <>
                <div className="treatment-tabs no-print" role="group" aria-label="Filter care guide">
                  <button
                    type="button"
                    className="filter-pill"
                    aria-pressed={selectedSection === 'all'}
                    onClick={() => setSelectedSection('all')}
                  >
                    All
                  </button>
                  {TREATMENT_SECTIONS.map((section) => (
                    <button
                      key={section.key}
                      type="button"
                      className="filter-pill"
                      aria-pressed={selectedSection === section.key}
                      onClick={() => setSelectedSection(section.key)}
                    >
                      {section.label}
                    </button>
                  ))}
                </div>

                <div className="treatment-list">
                  {visibleSections.map(({ key, label, accent }) => (
                    <article
                      key={key}
                      className="treatment-box"
                      style={{ borderInlineStartColor: accent }}
                    >
                      <div className="treatment-box-header" style={{ color: accent }}>
                        <span>{label}</span>
                      </div>
                      <p>{enhanced[key]}</p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Info size={18} color="#667085" style={{ flexShrink: 0, marginTop: 3 }} aria-hidden="true" />
                <p style={{ margin: 0, whiteSpace: 'pre-line', color: 'var(--color-text-muted)' }}>
                  {result.treatment}
                </p>
              </div>
            )}
          </section>

          <div className="results-actions no-print">
            <button type="button" className="btn btn-primary" onClick={onReset}>
              <Camera size={17} aria-hidden="true" />
              <span>Scan Another Leaf</span>
            </button>

            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              <Printer size={17} aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
