import { Component, type ReactNode } from 'react';

interface State { error: Error | null }

/** Si algo falla al dibujar la página, muestra un aviso en vez de dejarla en negro. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', background: '#050505', color: '#f4f0e6', fontFamily: 'system-ui, sans-serif' }}>
        <div>
          <h1 style={{ fontWeight: 600, fontSize: '1.6rem', margin: '0 0 10px' }}>Algo falló al cargar esta página</h1>
          <p style={{ color: '#a39d8c', margin: '0 0 22px' }}>Probá recargar. Si sigue pasando, avisanos.</p>
          <button onClick={() => location.assign('/')} style={{ background: '#c9a13b', color: '#000', border: 0, padding: '14px 28px', fontWeight: 600, cursor: 'pointer' }}>Ir al inicio</button>
          <pre style={{ marginTop: 28, color: '#6f6a5c', fontSize: '.75rem', whiteSpace: 'pre-wrap' }}>{this.state.error.message}</pre>
        </div>
      </div>
    );
  }
}
