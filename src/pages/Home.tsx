import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal';
import Counter from '../components/Counter';
import ProductCard from '../components/ProductCard';
import { api } from '../api';
import { CATEGORIES, waLink, type Product } from '../types';

const CAT_INFO: Record<string, { text: string; icon: string }> = {
  Tecnología: { text: 'Accesorios, audio y electrónica de consumo.', icon: 'M20 8h24a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4ZM28 48h8' },
  Hogar: { text: 'Decoración, cocina y organización.', icon: 'M8 30 32 10l24 20M14 28v26h36V28M26 54V38h12v16' },
  Moda: { text: 'Indumentaria y accesorios de diseño.', icon: 'M22 10 8 20l8 10 6-4v28h20V26l6 4 8-10-14-10q-4 8-10 8t-10-8Z' },
  Belleza: { text: 'Cuidado personal y bienestar.', icon: 'M32 8s16 18 16 30a16 16 0 0 1-32 0C16 26 32 8 32 8Z' },
  Deportes: { text: 'Equipamiento para entrenar y salir.', icon: 'M10 32a22 22 0 1 0 44 0 22 22 0 1 0-44 0M10 32h44M32 10c-14 14-14 30 0 44M32 10c14 14 14 30 0 44' },
  Herramientas: { text: 'Equipos para obra, taller y jardín.', icon: 'M44 8a12 12 0 0 0-10 16L10 48l6 6 24-24a12 12 0 0 0 16-10l-8 6-6-6 6-8Z' },
};

const STEPS = [
  ['Selección', 'Elegimos productos y proveedores con historial comprobado.'],
  ['Verificación', 'Inspeccionamos muestras y calidad antes de producir.'],
  ['Envío', 'Gestionamos transporte y trámites de importación.'],
  ['Entrega', 'Recibís tu pedido con seguimiento hasta el final.'],
];

function CategoryCard({ name, delay }: { name: string; delay: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const info = CAT_INFO[name];
  const move = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `rotateY(${(x - 0.5) * 16}deg) rotateX(${(0.5 - y) * 16}deg) translateZ(10px)`;
    el.style.setProperty('--mx', x * 100 + '%');
    el.style.setProperty('--my', y * 100 + '%');
  };
  return (
    <Reveal delay={delay}>
      <Link
        ref={ref}
        to={`/catalogo?cat=${encodeURIComponent(name)}`}
        className="card"
        onMouseMove={move}
        onMouseLeave={() => { if (ref.current) ref.current.style.transform = ''; }}
      >
        <svg viewBox="0 0 64 64"><path d={info.icon} /></svg>
        <h3>{name}</h3>
        <p>{info.text}</p>
      </Link>
    </Reveal>
  );
}

export default function Home() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [progress, setProgress] = useState(0);
  const [sent, setSent] = useState(false);
  const stepsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.products().then((all) => setFeatured(all.filter((p) => p.featured).slice(0, 3))).catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const el = stepsRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.3);
      setProgress(Math.max(0, Math.min(1, p * 1.6)));
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const email = (new FormData(e.target as HTMLFormElement).get('email') as string) || '';
    window.open(waLink(`Hola SEVARA, quiero recibir el catálogo y una cotización. Mi email: ${email}`), '_blank');
    setSent(true);
  };

  return (
    <>
      <section className="hero">
        <div className="wrap" style={{ width: '100%' }}>
          <h1 className="gold hw">SEVARA</h1>
          <div className="sub hw">GLOBAL GROUP</div>
          <p className="lead hw">Los mejores productos de China, seleccionados en origen y entregados en tu puerta con calidad verificada.</p>
          <div className="acts hw">
            <Link className="btn solid" to="/catalogo">Ver catálogo</Link>
            <Link className="btn" to="/#contacto">Pedir cotización</Link>
          </div>
        </div>
        <div className="cue" />
      </section>

      <section className="manifesto" id="nosotros">
        <div className="wrap">
          <Reveal as="h2">El mundo fabrica. Nosotros elegimos lo mejor.</Reveal>
          <Reveal as="p" className="intro">Trabajamos directamente con fábricas y proveedores de confianza en China. Revisamos cada producto antes de enviarlo, para que recibas solo lo que vale la pena.</Reveal>
          <Reveal className="stats">
            <div><Counter to={500} suffix="+" /><span>productos seleccionados</span></div>
            <div><Counter to={120} suffix="+" /><span>fábricas verificadas</span></div>
            <div><Counter to={98} suffix="%" /><span>pedidos entregados sin reclamos</span></div>
          </Reveal>
        </div>
      </section>

      {featured.length > 0 && (
        <section id="destacados">
          <div className="wrap">
            <Reveal as="h2">Productos destacados</Reveal>
            <div className="pgrid">
              {featured.map((p, i) => (
                <Reveal key={p.id} delay={i * 90}><ProductCard p={p} /></Reveal>
              ))}
            </div>
            <Reveal style={{ marginTop: 50 }}><Link className="btn" to="/catalogo">Ver todo el catálogo</Link></Reveal>
          </div>
        </section>
      )}

      <section id="proceso">
        <div className="wrap">
          <Reveal as="h2">De la fábrica a tu puerta</Reveal>
          <Reveal as="p" className="intro">Un camino claro, con control en cada etapa.</Reveal>
          <div className="steps" ref={stepsRef} style={{ ['--p' as string]: progress }}>
            {STEPS.map(([t, d], i) => (
              <Reveal key={t} className="step" delay={i * 90}>
                <i>{i + 1}</i><h3>{t}</h3><p>{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="categorias">
        <div className="wrap">
          <Reveal as="h2">Categorías</Reveal>
          <Reveal as="p" className="intro">Un catálogo curado, en constante crecimiento.</Reveal>
          <div className="cats">
            {CATEGORIES.map((c, i) => <CategoryCard key={c} name={c} delay={(i % 3) * 90} />)}
          </div>
        </div>
      </section>

      <section className="cta" id="contacto">
        <div className="wrap">
          <Reveal as="h2" className="gold">Empecemos tu pedido</Reveal>
          <Reveal as="p">Dejanos tu email y te enviamos el catálogo y una cotización a medida.</Reveal>
          <Reveal>
            <form className="cform" onSubmit={submit}>
              <input name="email" type="email" required placeholder="tu@email.com" aria-label="Email" />
              <button className="btn solid" type="submit">Recibir catálogo</button>
            </form>
          </Reveal>
          <div className="ok" role="status">{sent ? 'Gracias. Te escribiremos muy pronto.' : ''}</div>
        </div>
      </section>
    </>
  );
}
