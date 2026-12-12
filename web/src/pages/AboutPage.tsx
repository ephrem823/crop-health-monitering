import { useState } from 'react';
import { Camera, CheckCircle2, ChevronDown, ChevronUp, FileText, Info, TrendingUp } from 'lucide-react';

const HOW_IT_WORKS = [
  {
    icon: Camera,
    title: 'Capture or upload a leaf',
    desc: 'Snap a photo with your phone camera in the field, use a computer webcam, or upload an image file.',
  },
  {
    icon: CheckCircle2,
    title: 'Automated leaf inspection',
    desc: 'Our vision model checks the leaf across 50 crop disease and healthy classes in just a few seconds.',
  },
  {
    icon: FileText,
    title: 'Clear treatment options',
    desc: 'Read practical care steps in English, Amharic, or Afaan Oromoo, covering organic, traditional, and preventive care.',
  },
  {
    icon: TrendingUp,
    title: 'Keep field records',
    desc: 'Search past scans anytime and export clean PDF or CSV reports for farm teams and agricultural advisors.',
  },
];

const FAQ = [
  {
    q: 'How accurate are the scan results?',
    a: 'On validated test sets, the model achieves over 90% accuracy. For the best reading, take a sharp, well-lit photo of a single leaf. Any scan below 75% confidence is flagged as uncertain so you know to retake the photo.',
  },
  {
    q: 'Can I use this on both my phone and desktop computer?',
    a: 'Yes. The web app adjusts automatically for phones, tablets, and desktops. On mobile you can take photos directly with your rear camera; on desktop you can drag and drop files or use a connected webcam.',
  },
  {
    q: 'Does it need an internet connection?',
    a: 'Yes, an active connection is needed so your browser can send the leaf photo to the analysis server and fetch multilingual treatment guidance.',
  },
  {
    q: 'Which crops are included?',
    a: 'We currently cover 16 crops: Coffee, Enset, Maize, Potato, Tomato, Apple, Grape, Pepper, Peach, Orange, Strawberry, Squash, Blueberry, Cherry, Raspberry, and Soybean.',
  },
  {
    q: 'Are my photos stored?',
    a: 'Leaf images are analyzed in memory and are not saved permanently. Your scan history only stores the crop name, condition, confidence score, and date.',
  },
  {
    q: 'Which languages are available for treatment steps?',
    a: 'Every diagnosis provides guidance in English, Amharic (አማርኛ), and Afaan Oromoo.',
  },
];

const STATS = [
  { val: '50', lbl: 'Conditions Checked' },
  { val: '16', lbl: 'Crop Types' },
  { val: '3', lbl: 'Languages' },
  { val: '90%+', lbl: 'Accuracy' },
];

export default function AboutPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      <section className="hero" style={{ paddingBlock: 'clamp(28px, 4vw, 48px)' }}>
        <div className="container">
          <div className="hero-pill">
            <span>About EthioCrop</span>
          </div>
          <h1 className="hero-title" style={{ fontSize: 'clamp(1.85rem, 1.4rem + 1.8vw, 2.65rem)' }}>
            Practical crop health monitoring for real farms.
          </h1>
          <p className="hero-sub">
            Helping growers, cooperatives, and field advisors spot plant disease early and act with
            confidence — from any phone or desktop browser.
          </p>
          <p className="hero-local" style={{ marginBottom: 0 }}>
            ለኢትዮጵያ አርሶ አደሮች · Qonnaan bultootaa Itoophiyaaf
          </p>
        </div>
      </section>

      <div className="container">
        <div className="about-stats">
          {STATS.map((stat) => (
            <div key={stat.lbl} className="card about-stat-card">
              <strong>{stat.val}</strong>
              <span>{stat.lbl}</span>
            </div>
          ))}
        </div>

        <section className="page-section">
          <div className="about-grid">
            <div>
              <span className="section-eyebrow">Our purpose</span>
              <h2 className="section-title" style={{ marginBottom: 14 }}>
                Why we built EthioCrop
              </h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: 0 }}>
                Plant diseases can spread across a field long before a specialist is able to visit
                in person. EthioCrop puts fast, dependable leaf screening directly into the hands of
                farmers, farm managers, and extension teams on the devices they already use.
              </p>
              <p style={{ color: 'var(--color-text-muted)' }}>
                By pairing visual leaf analysis with clear treatment instructions in English,
                Amharic and Afaan Oromoo, growers can respond early, cut crop loss and keep clean
                records across seasons.
              </p>

              <div className="card disclaimer-box" style={{ marginTop: 20 }}>
                <Info size={19} color="#667085" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>
                  Field advisory note: Use scan results as a decision-support tool alongside local
                  agronomy guidance, especially before large-scale chemical applications.
                </span>
              </div>
            </div>

            <div>
              <span className="section-eyebrow">Workflow</span>
              <h2 className="section-title" style={{ marginBottom: 14 }}>
                How the platform works
              </h2>
              <div className="how-list">
                {HOW_IT_WORKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article key={item.title} className="card how-item">
                      <div className="icon-badge" aria-hidden="true">
                        <Icon size={19} />
                      </div>
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.desc}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="page-section" style={{ paddingTop: 0 }}>
          <div className="section-header">
            <span className="section-eyebrow">Questions</span>
            <h2 className="section-title">Frequently asked questions</h2>
          </div>

          <div className="faq-list">
            {FAQ.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card faq-card">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp size={18} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={18} aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && <p className="faq-answer">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
