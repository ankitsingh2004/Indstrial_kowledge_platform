import { useState, useEffect } from 'react';
import { equipment } from '../services/api';
import Layout from '../components/Layout';
import { Cpu, Loader, ChevronRight, Wrench, MapPin, Factory, Clock, Bot } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = {
  Pump: 'badge-blue', Valve: 'badge-cyan', Motor: 'badge-purple',
  'Heat Exchanger': 'badge-amber', Compressor: 'badge-green', Other: 'badge-gray'
};

export default function Equipment() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    equipment.list().then(r => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  const loadDetail = async (eq) => {
    setSelected(eq);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await equipment.get(eq.equipment_id);
      setDetail(res.data);
    } catch { toast.error('Failed to load details'); }
    setDetailLoading(false);
  };

  const filtered = items.filter(e =>
    e.name?.toLowerCase().includes(search.toLowerCase()) ||
    e.equipment_id?.toLowerCase().includes(search.toLowerCase()) ||
    e.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 12, color: 'var(--accent-blue)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>⚙️ Equipment Registry</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Equipment Knowledge Base</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>Browse equipment, view specs, maintenance schedules, and get AI recommendations</p>
      </div>

      <div style={{ display: 'flex', gap: 20 }}>
        {/* List */}
        <div style={{ flex: 1 }}>
          <div style={{ marginBottom: 16 }}>
            <input className="input" placeholder="Search equipment by ID, name, or category..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, gap: 12, color: 'var(--text-muted)' }}>
              <Loader size={20} className="animate-spin" /> Loading equipment...
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map(eq => (
                <div key={eq.id} className="card" onClick={() => loadDetail(eq)}
                  style={{ padding: '16px 20px', cursor: 'pointer', borderColor: selected?.id === eq.id ? 'var(--accent-blue)' : 'var(--border)', background: selected?.id === eq.id ? 'rgba(59,130,246,0.05)' : 'var(--bg-card)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Cpu size={20} color="var(--accent-blue)" />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{eq.equipment_id}</span>
                          <span className={`badge ${CATEGORY_COLORS[eq.category] || 'badge-gray'}`}>{eq.category}</span>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{eq.name}</div>
                        {eq.location && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                            <MapPin size={10} /> {eq.location}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {eq.maintenance_interval_days && (
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Maintenance every</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-amber)' }}>{eq.maintenance_interval_days}d</div>
                        </div>
                      )}
                      <ChevronRight size={16} color="var(--text-muted)" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="card animate-slide-up" style={{ width: 380, flexShrink: 0, padding: 24, height: 'fit-content', position: 'sticky', top: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{selected.equipment_id}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selected.name}</div>
              </div>
              <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
            </div>

            {detailLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
                <Loader size={24} className="animate-spin" color="var(--accent-blue)" />
              </div>
            ) : detail && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[
                    ['Category', detail.category, 'var(--accent-blue)'],
                    ['Location', detail.location || '—', 'var(--accent-cyan)'],
                    ['Manufacturer', detail.manufacturer || '—', 'var(--accent-purple)'],
                    ['Maint. Interval', detail.maintenance_interval_days ? `${detail.maintenance_interval_days} days` : '—', 'var(--accent-amber)'],
                  ].map(([k, v, c]) => (
                    <div key={k} style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{k}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: c || 'var(--text-primary)' }}>{v}</div>
                    </div>
                  ))}
                </div>

                {detail.description && (
                  <div style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {detail.description}
                  </div>
                )}

                {detail.ai_recommendations?.length > 0 && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: 12, fontWeight: 700, color: 'var(--accent-cyan)' }}>
                      <Bot size={14} /> AI Maintenance Recommendations
                    </div>
                    <div style={{ padding: 14, background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: 10, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                      {detail.ai_recommendations[0]}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
