// SmartSearch.jsx
import { useState } from 'react';
import { search } from '../services/api';
import Layout from '../components/Layout';
import { Search, Loader, FileText, ChevronDown, ChevronUp, Zap } from 'lucide-react';

const DOC_TYPES = ['All', 'Manual', 'SOP', 'Drawing', 'Report', 'Safety Guideline'];

function ResultCard({ result, index }) {
  const [open, setOpen] = useState(index < 2);
  return (
    <div className="card animate-slide-up" style={{ padding: 0, overflow: 'hidden', animationDelay: `${index * 0.05}s` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', cursor: 'pointer', borderBottom: open ? '1px solid var(--border)' : 'none' }} onClick={() => setOpen(!open)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)' }}>
            {index + 1}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{result.doc_name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Chunk {result.chunk_index + 1} · Page ~{result.page_estimate}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: result.score > 0.7 ? 'var(--accent-green)' : result.score > 0.4 ? 'var(--accent-amber)' : 'var(--text-muted)' }}>
              {(result.score * 100).toFixed(0)}%
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>relevance</div>
          </div>
          {open ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
        </div>
      </div>
      {open && (
        <div style={{ padding: '14px 20px' }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
            {result.chunk_text}
          </p>
        </div>
      )}
    </div>
  );
}

export function SmartSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [docType, setDocType] = useState('All');

  const doSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await search.query(query, docType === 'All' ? null : docType);
      setResults(res.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <Layout>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>🔍 Semantic Search</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Smart Document Search</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>AI-powered semantic search across all your industrial documents</p>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="input" placeholder="Search equipment, procedures, specifications..." value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && doSearch()}
              style={{ paddingLeft: 42, fontSize: 15, padding: '12px 14px 12px 42px' }} />
          </div>
          <button className="btn-primary" onClick={doSearch} disabled={loading || !query.trim()} style={{ padding: '12px 24px' }}>
            {loading ? <Loader size={16} className="animate-spin" /> : <><Zap size={16} /> Search</>}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {DOC_TYPES.map(t => (
            <button key={t} onClick={() => setDocType(t)}
              style={{ padding: '6px 14px', borderRadius: 20, border: `1px solid ${docType === t ? 'var(--accent-blue)' : 'var(--border)'}`, background: docType === t ? 'rgba(59,130,246,0.15)' : 'transparent', color: docType === t ? 'var(--accent-blue)' : 'var(--text-muted)', fontWeight: 600, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif' }}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {results && (
        <div>
          <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>{results.total} results</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>for "{results.query}"</span>
          </div>
          {results.results.length === 0 ? (
            <div className="card" style={{ padding: '48px 32px', textAlign: 'center' }}>
              <Search size={32} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.3 }} />
              <p style={{ color: 'var(--text-muted)', margin: 0 }}>No results found. Try uploading more documents or different search terms.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {results.results.map((r, i) => <ResultCard key={i} result={r} index={i} />)}
            </div>
          )}
        </div>
      )}

      {!results && !loading && (
        <div style={{ textAlign: 'center', padding: '64px 32px', color: 'var(--text-muted)' }}>
          <Search size={48} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.2 }} />
          <p style={{ fontSize: 15, color: 'var(--text-secondary)', margin: '0 0 8px', fontWeight: 600 }}>Semantic search powered by AI</p>
          <p style={{ fontSize: 13, margin: 0 }}>Search for equipment IDs, procedures, specifications, or any technical term</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 20 }}>
            {['Pump P-101', 'Vibration analysis', 'Lockout Tagout', 'Bearing failure', 'Maintenance schedule'].map(s => (
              <button key={s} onClick={() => { setQuery(s); }}
                style={{ padding: '7px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', fontFamily: 'Inter, sans-serif' }}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
