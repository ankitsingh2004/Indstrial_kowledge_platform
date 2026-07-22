import Sidebar from './Sidebar';

export default function Layout({ children }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ marginLeft: 240, flex: 1, minHeight: '100vh', background: 'var(--bg-primary)' }} className="grid-bg">
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '32px 28px' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
