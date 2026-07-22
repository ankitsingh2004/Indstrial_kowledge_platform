import { useState, useEffect } from 'react';
import { admin, documents } from '../services/api';
import Layout from '../components/Layout';
import { Shield, Users, FileText, Loader, CheckCircle, XCircle } from 'lucide-react';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      admin.users().then(r => setUsers(r.data)),
      documents.list().then(r => setDocs(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, gap: 12, color: 'var(--text-muted)' }}>
        <Loader size={20} className="animate-spin" /> Loading admin panel...
      </div>
    </Layout>
  );

  const totalStorage = docs.reduce((s, d) => s + (d.file_size || 0), 0);
  const formatBytes = b => b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(1)} MB`;

  return (
    <Layout>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>🛡️ Admin Panel</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>System Administration</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>Manage users, documents, and platform settings</p>
      </div>

      {/* Summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Total Users', value: users.length, icon: Users, color: '#3b82f6' },
          { label: 'Active Users', value: users.filter(u => u.is_active).length, icon: CheckCircle, color: '#10b981' },
          { label: 'Total Documents', value: docs.length, icon: FileText, color: '#06b6d4' },
          { label: 'Storage Used', value: formatBytes(totalStorage), icon: Shield, color: '#f59e0b' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 6 }}>{s.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
              </div>
              <s.icon size={20} color={s.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Users table */}
      <div className="card" style={{ overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={16} color="var(--accent-blue)" />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Users ({users.length})</h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['ID', 'Username', 'Email', 'Full Name', 'Role', 'Status', 'Joined'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>#{u.id}</td>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{u.username}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-secondary)' }}>{u.email}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-secondary)' }}>{u.full_name || '—'}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span className={`badge ${u.role === 'admin' ? 'badge-red' : 'badge-blue'}`}>{u.role}</span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  {u.is_active
                    ? <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--accent-green)' }}><CheckCircle size={13} /> Active</span>
                    : <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--accent-red)' }}><XCircle size={13} /> Inactive</span>}
                </td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{new Date(u.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Documents table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={16} color="var(--accent-cyan)" />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Documents ({docs.length})</h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['File', 'Type', 'Status', 'Chunks', 'Size', 'Uploaded'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {docs.map(d => (
              <tr key={d.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-primary)', maxWidth: 200 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.filename}</div>
                </td>
                <td style={{ padding: '12px 16px' }}><span className="badge badge-blue">{d.doc_type}</span></td>
                <td style={{ padding: '12px 16px' }}>
                  <span className={`badge ${d.status === 'ready' ? 'badge-green' : d.status === 'processing' ? 'badge-blue' : 'badge-red'}`}>{d.status}</span>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{d.total_chunks || '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{d.file_size ? formatBytes(d.file_size) : '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>{new Date(d.upload_date).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
