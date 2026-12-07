// Datos iniciales: se usan mientras no se haya guardado nada.
export const DEFAULT_SETTINGS = {
  storeName: 'SEVARA',
  whatsapp: '',
  email: '',
  instagram: '',
  notice: '',
  currency: 'USD',
  heroTitle: 'Calidad global,',
  heroAccent: 'directo a tu puerta.',
  heroText: 'Productos seleccionados con cuidado. Elegí lo que te guste y consultanos por WhatsApp.',
};

export const SEED_CATEGORIES = [
  { id: 'tecnologia', name: 'Tecnología' },
  { id: 'hogar', name: 'Hogar' },
  { id: 'moda', name: 'Moda' },
  { id: 'belleza', name: 'Belleza' },
  { id: 'deportes', name: 'Deportes' },
  { id: 'herramientas', name: 'Herramientas' },
];

const p = (id, name, category, price, description, createdAt) => ({
  id, name, category, price, currency: 'USD', description, images: [], active: true, available: true, createdAt,
});

export const SEED_PRODUCTS = [
  p('p1', 'Auriculares inalámbricos con cancelación de ruido', 'tecnologia', 49, '30 horas de batería y estuche de carga.', 6),
  p('p2', 'Lámpara de escritorio LED', 'hogar', 28, 'Luz regulable en tres tonos, base de metal y carga inalámbrica integrada.', 5),
  p('p3', 'Set de organizadores de cocina', 'hogar', 22, 'Ocho piezas apilables en acero inoxidable.', 4),
  p('p4', 'Smartwatch deportivo', 'deportes', 59, 'GPS, monitor cardíaco y resistencia al agua hasta 50 metros.', 3),
  p('p5', 'Taladro inalámbrico 20V', 'herramientas', 65, 'Dos baterías, maletín y 30 accesorios incluidos.', 2),
  p('p6', 'Set de cuidado facial', 'belleza', 34, 'Rodillo, gua sha y limpiador sónico en estuche de regalo.', 1),
];
