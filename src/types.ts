export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  currency: string;
  description: string;
  images: string[];
  active: boolean;
  available: boolean;
  createdAt: number;
}

export interface Settings {
  storeName: string;
  whatsapp: string;
  email: string;
  instagram: string;
  notice: string;
  currency: string;
  heroTitle: string;
  heroAccent: string;
  heroText: string;
}

export const DEFAULT_SETTINGS: Settings = {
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

export const money = (p: Pick<Product, 'price' | 'currency'>) =>
  p.price > 0
    ? new Intl.NumberFormat('es-AR', { style: 'currency', currency: p.currency || 'USD', maximumFractionDigits: 2 }).format(p.price)
    : 'Consultar precio';

/** Enlace de contacto: WhatsApp si está cargado, si no email, si no nada. */
export const contactLink = (s: Settings, text: string): string | null => {
  const n = s.whatsapp.replace(/\D/g, '');
  if (n) return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
  if (s.email) return `mailto:${s.email}?subject=${encodeURIComponent('Consulta')}&body=${encodeURIComponent(text)}`;
  return null;
};

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
