import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { clearHistory, getHistory, searchHistory } from '../services/api';
import type { HistoryItem } from '../types/diagnosis';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isHealthyItem(item: HistoryItem): boolean {
  return item.disease_name.toLowerCase().includes('healthy');
}

function formatDate(ts: string): string {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return ts;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [clearing, setClearing] = useState(false);

  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    void loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHistory();
      setHistory(data.history ?? []);
      setSelectedIds(new Set());
    } catch {
      setError('Could not load scan history. Make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      await loadAll();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await searchHistory(trimmed);
      setHistory(data.results ?? []);
      setSelectedIds(new Set());
    } catch {
      setError('Search failed. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (history.length > 0 && selectedIds.size === history.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(history.map((item) => item.id)));
    }
  };

  const handleConfirmClear = async () => {
    setClearing(true);
    try {
      await clearHistory();
      setHistory([]);
      setQuery('');
      setSelectedIds(new Set());
      confirmDialogRef.current?.close();
    } catch {
      setError('Failed to clear history.');
    } finally {
      setClearing(false);
    }
  };

  const getSelectedItems = () =>
    selectedIds.size > 0 ? history.filter((item) => selectedIds.has(item.id)) : history;

  const exportCSV = () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    const header = ['ID', 'Crop', 'Condition', 'Status', 'Confidence (%)', 'Timestamp'];
    const rows = items.map((item) => [
      String(item.id),
      item.crop_name,
      item.disease_name.replace(/_/g, ' '),
      isHealthyItem(item) ? 'Healthy' : 'Needs Care',
      (item.confidence * 100).toFixed(1),
      item.timestamp,
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ethiocrop-scans-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportPDFReport = () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    const healthyCount = items.filter(isHealthyItem).length;
    const diseasedCount = items.length - healthyCount;

    const rowsHtml = items
      .map((item, idx) => {
        const healthy = isHealthyItem(item);
        return `
          <tr style="background:${idx % 2 === 0 ? '#f8faf9' : '#ffffff'}">
            <td style="padding:10px 14px;border-bottom:1px solid #e4e7ec;font-weight:700;color:#101828">${escapeHtml(item.crop_name)}</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e4e7ec;text-transform:capitalize">${escapeHtml(item.disease_name.replace(/_/g, ' '))}</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e4e7ec">
              <span style="background:${healthy ? '#ecfdf3' : '#fef3f2'};color:${healthy ? '#14532d' : '#b42318'};padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600">
                ${healthy ? 'Healthy' : 'Needs Care'}
              </span>
            </td>
            <td style="padding:10px 14px;border-bottom:1px solid #e4e7ec;font-weight:700;color:#15803d">${(item.confidence * 100).toFixed(1)}%</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e4e7ec;color:#667085;font-size:12px">${escapeHtml(new Date(item.timestamp).toLocaleString())}</td>
          </tr>
        `;
      })
      .join('');

    const html = `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>EthioCrop — Field Scan Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; margin: 0; padding: 32px; color: #101828; }
            .header { background: #14532d; color: white; padding: 24px 28px; border-radius: 12px; margin-bottom: 24px; }
            .header h1 { margin: 0 0 6px; font-size: 22px; }
            .header p { margin: 0; opacity: 0.85; font-size: 13px; }
            .meta { display: flex; gap: 16px; margin-bottom: 22px; }
            .meta-box { background: #f8faf9; border: 1px solid #e4e7ec; border-radius: 10px; padding: 12px 18px; min-width: 110px; }
            .meta-box strong { display: block; font-size: 20px; color: #14532d; }
            .meta-box span { font-size: 12px; color: #667085; }
            table { width: 100%; border-collapse: collapse; }
            thead { background: #101828; color: white; }
            th { padding: 11px 14px; text-align: left; font-size: 13px; }
            .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e4e7ec; font-size: 12px; color: #667085; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>EthioCrop — Field Scan Report</h1>
            <p>Generated on ${escapeHtml(new Date().toLocaleString())}</p>
          </div>
          <div class="meta">
            <div class="meta-box"><strong>${items.length}</strong><span>Total Scans</span></div>
            <div class="meta-box"><strong>${healthyCount}</strong><span>Healthy</span></div>
            <div class="meta-box"><strong>${diseasedCount}</strong><span>Needs Care</span></div>
          </div>
          <table>
            <thead>
              <tr><th>Crop</th><th>Condition</th><th>Status</th><th>Confidence</th><th>Date &amp; Time</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="footer">EthioCrop · Crop Health Monitoring Platform</div>
        </body>
      </html>`;

    const printWin = window.open('', '_blank', 'noopener,noreferrer');
    if (printWin) {
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      printWin.print();
    } else {
      window.print();
    }
  };

  const allSelected = history.length > 0 && selectedIds.size === history.length;
  const healthyCount = history.filter(isHealthyItem).length;
  const diseasedCount = history.length - healthyCount;

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <h1>Scan History</h1>
          <p>Search past leaf checks and export PDF or CSV field reports.</p>
        </div>
      </div>

      <div className="container history-page">
        <section className="card history-toolbar no-print" aria-label="History controls">
          <form className="search-form" onSubmit={(e) => void handleSearch(e)}>
            <label htmlFor="history-search" className="sr-only">
              Search crop or condition
            </label>
            <div className="search-input-wrap">
              <Search size={17} color="#667085" aria-hidden="true" />
              <input
                id="history-search"
                type="search"
                className="search-input"
                placeholder="Search by crop or condition (e.g. Tomato, Rust)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  className="icon-clear-btn"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    void loadAll();
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <button type="submit" className="btn btn-primary">
              Search
            </button>
          </form>

          <div className="history-controls-row">
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                disabled={history.length === 0}
                style={{ inlineSize: 17, blockSize: 17, accentColor: 'var(--color-primary)' }}
              />
              <span>{allSelected ? 'Deselect All' : 'Select All'}</span>
            </label>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {history.length > 0 && (
                <>
                  <button type="button" className="btn btn-primary" onClick={exportPDFReport}>
                    <Download size={16} aria-hidden="true" />
                    <span>
                      {selectedIds.size > 0
                        ? `Print / PDF (${selectedIds.size})`
                        : 'Print / PDF All'}
                    </span>
                  </button>

                  <button type="button" className="btn btn-secondary" onClick={exportCSV}>
                    <FileSpreadsheet size={16} aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-outline"
                    onClick={() => confirmDialogRef.current?.showModal()}
                    aria-label="Clear all scan history"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>Clear All</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div>{error}</div>
          </div>
        )}

        {!loading && history.length > 0 && (
          <div className="history-summary-strip" aria-label="History summary">
            <div className="card summary-mini">
              <strong>{history.length}</strong>
              <span>Total Scans</span>
            </div>
            <div className="card summary-mini">
              <strong style={{ color: 'var(--color-primary)' }}>{healthyCount}</strong>
              <span>Healthy</span>
            </div>
            <div className="card summary-mini">
              <strong style={{ color: 'var(--color-danger)' }}>{diseasedCount}</strong>
              <span>Needs Care</span>
            </div>
          </div>
        )}

        {loading ? (
          <div className="card empty-state" role="status">
            <div className="spinner" aria-hidden="true" />
            <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>Loading scan records...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-icon" aria-hidden="true">
              <Clock size={30} />
            </div>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>No scans recorded yet</h2>
            <p style={{ margin: 0, color: 'var(--color-text-muted)', maxWidth: '40ch' }}>
              Once you scan a leaf photo, the result is saved here for quick lookup and reporting.
            </p>
          </div>
        ) : (
          <>
            <div className="history-cards-mobile">
              {history.map((item) => {
                const selected = selectedIds.has(item.id);
                const healthy = isHealthyItem(item);
                const pct = Math.round(item.confidence * 100);
                return (
                  <article
                    key={item.id}
                    className={`card history-card ${selected ? 'selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`Select ${item.crop_name} ${item.disease_name.replace(/_/g, ' ')}`}
                      style={{
                        inlineSize: 19,
                        blockSize: 19,
                        marginTop: 2,
                        accentColor: 'var(--color-primary)',
                        flexShrink: 0,
                      }}
                    />

                    <div style={{ flex: 1, minInlineSize: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 6,
                        }}
                      >
                        <span className="crop-pill">{item.crop_name}</span>
                        <span className={`status-pill-sm ${healthy ? 'healthy' : 'diseased'}`}>
                          {healthy ? (
                            <CheckCircle2 size={13} aria-hidden="true" />
                          ) : (
                            <AlertCircle size={13} aria-hidden="true" />
                          )}
                          <span>{healthy ? 'Healthy' : 'Needs Care'}</span>
                        </span>
                      </div>

                      <div
                        style={{
                          fontWeight: 600,
                          textTransform: 'capitalize',
                          marginBottom: 8,
                        }}
                      >
                        {item.disease_name.replace(/_/g, ' ')}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          fontSize: '0.82rem',
                        }}
                      >
                        <div className="confidence-track" style={{ flex: 1, blockSize: 6 }}>
                          <div
                            className="confidence-fill"
                            style={{ width: `${pct}%`, backgroundColor: 'var(--color-primary)' }}
                          />
                        </div>
                        <strong style={{ color: 'var(--color-primary)' }}>{pct}%</strong>
                        <span style={{ color: 'var(--color-text-light)' }}>
                          {formatDate(item.timestamp)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="card history-table-wrap">
              <table className="history-table">
                <caption className="sr-only">Crop scan history records</caption>
                <thead>
                  <tr>
                    <th scope="col" style={{ inlineSize: 44 }}>
                      <span className="sr-only">Select</span>
                    </th>
                    <th scope="col">Crop</th>
                    <th scope="col">Condition</th>
                    <th scope="col">Status</th>
                    <th scope="col">Confidence</th>
                    <th scope="col">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => {
                    const selected = selectedIds.has(item.id);
                    const healthy = isHealthyItem(item);
                    const pct = Math.round(item.confidence * 100);
                    return (
                      <tr key={item.id} className={selected ? 'selected' : ''}>
                        <td>
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelect(item.id)}
                            aria-label={`Select ${item.crop_name} ${item.disease_name.replace(/_/g, ' ')}`}
                            style={{
                              inlineSize: 17,
                              blockSize: 17,
                              accentColor: 'var(--color-primary)',
                            }}
                          />
                        </td>
                        <td>
                          <span className="crop-pill">{item.crop_name}</span>
                        </td>
                        <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                          {item.disease_name.replace(/_/g, ' ')}
                        </td>
                        <td>
                          <span className={`status-pill-sm ${healthy ? 'healthy' : 'diseased'}`}>
                            {healthy ? (
                              <CheckCircle2 size={13} aria-hidden="true" />
                            ) : (
                              <AlertCircle size={13} aria-hidden="true" />
                            )}
                            <span>{healthy ? 'Healthy' : 'Needs Care'}</span>
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              className="confidence-track"
                              style={{ inlineSize: 90, blockSize: 6 }}
                            >
                              <div
                                className="confidence-fill"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: 'var(--color-primary)',
                                }}
                              />
                            </div>
                            <strong style={{ color: 'var(--color-primary)' }}>{pct}%</strong>
                          </div>
                        </td>
                        <td style={{ color: 'var(--color-text-muted)' }}>
                          {formatDate(item.timestamp)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <dialog ref={confirmDialogRef} className="confirm-dialog" aria-labelledby="clear-dialog-title">
        <h2 id="clear-dialog-title">Clear all scan history?</h2>
        <p>
          This removes every saved scan record from the database and cannot be undone.
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => confirmDialogRef.current?.close()}
            disabled={clearing}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger-outline"
            style={{
              background: 'var(--color-danger)',
              color: '#ffffff',
              borderColor: 'var(--color-danger)',
            }}
            onClick={() => void handleConfirmClear()}
            disabled={clearing}
          >
            {clearing ? 'Deleting...' : 'Delete All'}
          </button>
        </div>
      </dialog>
    </>
  );
}
