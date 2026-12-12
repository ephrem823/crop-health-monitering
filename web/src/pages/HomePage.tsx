import { ArrowRight, Camera, CheckCircle2, Eye, FileText, Globe, ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../components/Layout';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
}

const FEATURES = [
  {
    icon: Camera,
    label: 'Fast leaf checks',
    desc: 'Upload a photo or snap one directly with your phone or computer camera and get results in seconds.',
  },
  {
    icon: Globe,
    label: 'Three languages',
    desc: 'Read clear care instructions in English, Amharic (አማርኛ), and Afaan Oromoo.',
  },
  {
    icon: Eye,
    label: 'Visual scan map',
    desc: 'See the exact spots on the leaf that triggered the finding so you can verify it yourself.',
  },
  {
    icon: ShieldCheck,
    label: 'Practical remedies',
    desc: 'Compare organic, traditional, and field-tested prevention steps in one place.',
  },
];

const STEPS = [
  {
    title: 'Take or upload a leaf photo',
    desc: 'Use your smartphone camera in the field or drop an image from your computer.',
  },
  {
    title: 'Review the scan result',
    desc: 'We check 50 common crop conditions and highlight the affected area on the leaf.',
  },
  {
    title: 'Follow a clear treatment plan',
    desc: 'Get step-by-step guidance in your language and save the record for later.',
  },
];

const CROPS = [
  'Coffee',
  'Enset',
  'Maize',
  'Potato',
  'Tomato',
  'Apple',
  'Grape',
  'Pepper',
  'Peach',
  'Orange',
  'Strawberry',
  'Squash',
  'Blueberry',
  'Cherry',
  'Raspberry',
  'Soybean',
];

export default function HomePage({ onNavigate }: HomePageProps) {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-pill">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Built for farms, cooperatives, and agronomists</span>
            </div>

            <h1 className="hero-title">Catch crop disease before it costs your harvest.</h1>

            <p className="hero-sub">
              Take a quick photo of a leaf on your phone or computer. EthioCrop identifies the
              issue in seconds and gives you practical treatment steps in English, Amharic, or
              Afaan Oromoo.
            </p>

            <p className="hero-local">ለኢትዮጵያ አርሶ አደሮች · Qonnaan bultootaa Itoophiyaaf</p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('diagnosis')}
              >
                <Camera size={18} aria-hidden="true" />
                <span>Scan a Leaf</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate('history')}
              >
                <FileText size={17} aria-hidden="true" />
                <span>Past Scans</span>
              </button>
            </div>
          </div>

          <aside className="hero-preview-card" aria-label="Platform overview">
            <div className="preview-card-head">
              <span className="preview-card-title">Field Scan Overview</span>
              <span className="status-pill-sm healthy">16 Crops Supported</span>
            </div>

            <div className="preview-metrics">
              <div className="preview-metric">
                <strong>50</strong>
                <span>Conditions</span>
              </div>
              <div className="preview-metric">
                <strong>3</strong>
                <span>Languages</span>
              </div>
              <div className="preview-metric">
                <strong>90%+</strong>
                <span>Test accuracy</span>
              </div>
            </div>

            <div className="preview-sample-list">
              <div className="preview-sample-row">
                <span>Coffee · Leaf Rust</span>
                <span className="status-pill-sm diseased">Needs Care</span>
              </div>
              <div className="preview-sample-row">
                <span>Maize · Healthy Leaf</span>
                <span className="status-pill-sm healthy">Healthy</span>
              </div>
              <div className="preview-sample-row">
                <span>Tomato · Early Blight</span>
                <span className="status-pill-sm diseased">Needs Care</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section container">
        <div className="section-header">
          <span className="section-eyebrow">How it works</span>
          <h2 className="section-title">From leaf photo to action in three steps</h2>
        </div>

        <div className="steps-grid">
          {STEPS.map((step, index) => (
            <article key={step.title} className="card step-card">
              <div className="step-index" aria-hidden="true">
                {index + 1}
              </div>
              <div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="page-section container" style={{ paddingTop: 0 }}>
        <div className="section-header">
          <span className="section-eyebrow">Why EthioCrop</span>
          <h2 className="section-title">Simple tools built for daily field work</h2>
        </div>

        <div className="features-grid">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.label} className="card feature-card">
                <div className="icon-badge" aria-hidden="true">
                  <Icon size={20} />
                </div>
                <h3>{feature.label}</h3>
                <p>{feature.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="page-section container" style={{ paddingTop: 0 }}>
        <div className="section-header">
          <span className="section-eyebrow">Crop coverage</span>
          <h2 className="section-title">16 supported crops</h2>
          <p className="section-subtitle">
            Covers major Ethiopian cash and staple crops alongside common orchard and vegetable
            varieties.
          </p>
        </div>

        <ul className="crops-grid">
          {CROPS.map((crop) => (
            <li key={crop} className="crop-chip">
              <span className="crop-dot" aria-hidden="true" />
              <span>{crop}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="page-section container" style={{ paddingTop: 0 }}>
        <div className="bottom-cta">
          <div>
            <h2>Ready to check a crop?</h2>
            <p>Catching leaf disease early can protect up to half of your seasonal yield.</p>
          </div>
          <button
            type="button"
            className="btn btn-white"
            onClick={() => onNavigate('diagnosis')}
          >
            <Camera size={18} aria-hidden="true" />
            <span>Start a Scan</span>
          </button>
        </div>
      </section>
    </>
  );
}
