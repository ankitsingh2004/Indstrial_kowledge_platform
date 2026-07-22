import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { documents } from '../services/api';
import Layout from '../components/Layout';
import { FileText, Trash2, Eye, RefreshCw, Search, Filter, Download, ChevronDown, Loader, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

function StatusBadge({ status }) {
  const map = {
    ready: { cls: 'badge-green', label: 'Ready', dot: 'green' },
    processing: { cls: 'badge-blue', label: 'Processing', dot: 'blue' },
    failed: { cls: 'badge-red', label: 'Failed', dot: 'red' },
  };
  const s = map[status] || map.processing;
  return (
    <span className={`badge ${s.cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span className={`status-dot ${s.dot}`} />
      {s.label}
    </span>
  );
}

const TYPE_COLORS = {
  Manual: 'badge-blue', SOP: 'badge-green', Drawing: 'badge-purple',
  Report: 'badge-amber', 'Safety Guideline': 'badge-red', Other: 'badge-gray'
};

const EXT_COLORS = { pdf: '#ef4444', docx: '#3b82f6', txt: '#64748b' };

function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    documents.list().then(r => setDocs(r.data)).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.filename}"? This cannot be undone.`)) return;
    setDeleting(doc.id);
    try {
      await documents.delete(doc.id);
      toast.success('Document deleted');
      setDocs(d => d.filter(x => x.id !== doc.id));
      if (selected?.id === doc.id) setSelected(null);
    } catch {
      toast.error('Delete failed');
    }
    setDeleting(null);
  };

  const filtered = docs.filter(d => {
    const matchSearch = d.filename.toLowerCase().includes(search.toLowerCase()) ||
      (d.summary || '').toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'All' || d.doc_type === filterType;
    return matchSearch && matchType;
  });

  const types = ['All', ...Array.from(new Set(docs.map(d => d.doc_type)))];

  return (
    <Layout>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>📁 Document Library</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Documents</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>{docs.length} document{docs.length !== 1 ? 's' : ''} in library</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-secondary" onClick={load}><RefreshCw size={14} /> Refresh</button>
            <button className="btn-primary" onClick={() => navigate('/upload')}><Upload size={14} /> Upload</button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="input" placeholder="Search documents..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36 }} />
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {types.map(t => (
            <button key={t} onClick={() => setFilterType(t)}
              style={{
                padding: '8px 14px', borderRadius: 8, border: `1px solid ${filterType === t ? 'var(--accent-blue)' : 'var(--border)'}`,
                background: filterType === t ? 'rgba(59,130,246,0.15)' : 'transparent',
                color: filterType === t ? 'var(--accent-blue)' : 'var(--text-muted)',
                fontWeight: 600, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif'
              }}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 380px' : '1fr', gap: 20 }}>
        {/* Table */}
        <div className="card" style={{ overflow: 'hidden' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 12, color: 'var(--text-muted)' }}>
              <Loader size={20} className="animate-spin" /> Loading...
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 32px', color: 'var(--text-muted)' }}>
              <FileText size={40} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.3 }} />
              <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', margin: '0 0 8px' }}>No documents found</p>
              <p style={{ fontSize: 13, margin: '0 0 20px' }}>
                {search ? 'Try a different search term' : 'Upload your first document to get started'}
              </p>
              {!search && <button className="btn-primary" onClick={() => navigate('/upload')}><Upload size={14} /> Upload Document</button>}
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Document', 'Type', 'Status', 'Size', 'Chunks', 'Uploaded', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(doc => (
                  <tr key={doc.id} onClick={() => setSelected(selected?.id === doc.id ? null : doc)}
                    style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.15s', background: selected?.id === doc.id ? 'rgba(59,130,246,0.06)' : 'transparent' }}
                    onMouseEnter={e => e.currentTarget.style.background = selected?.id === doc.id ? 'rgba(59,130,246,0.08)' : 'var(--bg-secondary)'}
                    onMouseLeave={e => e.currentTarget.style.background = selected?.id === doc.id ? 'rgba(59,130,246,0.06)' : 'transparent'}
                  >
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: `${EXT_COLORS[doc.file_type] || '#64748b'}20`, border: `1px solid ${EXT_COLORS[doc.file_type] || '#64748b'}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FileText size={14} color={EXT_COLORS[doc.file_type] || '#64748b'} />
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.filename}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{doc.file_type?.toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}><span className={`badge ${TYPE_COLORS[doc.doc_type] || 'badge-gray'}`}>{doc.doc_type}</span></td>
                    <td style={{ padding: '14px 16px' }}><StatusBadge status={doc.status} /></td>
                    <td style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{formatSize(doc.file_size)}</td>
                    <td style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{doc.total_chunks || '—'}</td>
                    <td style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{new Date(doc.upload_date).toLocaleDateString()}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                        <button className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => setSelected(s => s?.id === doc.id ? null : doc)}>
                          <Eye size={13} />
                        </button>
                        <button className="btn-danger" style={{ padding: '6px 10px' }} onClick={() => handleDelete(doc)} disabled={deleting === doc.id}>
                          {deleting === doc.id ? <Loader size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="card animate-slide-up" style={{ padding: 24, height: 'fit-content', position: 'sticky', top: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Document Details</h3>
              <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ padding: 16, background: 'var(--bg-secondary)', borderRadius: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, wordBreak: 'break-word' }}>{selected.filename}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <StatusBadge status={selected.status} />
                  <span className={`badge ${TYPE_COLORS[selected.doc_type] || 'badge-gray'}`}>{selected.doc_type}</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  ['File Size', formatSize(selected.file_size)],
                  ['File Type', selected.file_type?.toUpperCase()],
                  ['Pages', selected.page_count || '—'],
                  ['Chunks', selected.total_chunks || '—'],
                  ['Uploaded', new Date(selected.upload_date).toLocaleDateString()],
                ].map(([k, v]) => (
                  <div key={k} style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{k}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{v}</div>
                  </div>
                ))}
              </div>

              {selected.summary && (
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>AI Summary</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, background: 'var(--bg-secondary)', padding: 12, borderRadius: 8 }}>{selected.summary}</div>
                </div>
              )}

              {selected.key_points?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Key Points</div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selected.key_points.map((p, i) => (
                      <li key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.equipment_list?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Equipment Found</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selected.equipment_list.map((eq, i) => (
                      <span key={i} className="badge badge-cyan">{eq}</span>
                    ))}
                  </div>
                </div>
              )}

              <button className="btn-primary" style={{ justifyContent: 'center' }} onClick={() => navigate('/chat')}>
                Ask AI about this document
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
