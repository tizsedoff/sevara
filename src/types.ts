export const CATEGORIES = ['Tecnología', 'Hogar', 'Moda', 'Belleza', 'Deportes', 'Herramientas'] as const;

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  currency: string;
  description: string;
  image: string;
  featured: boolean;
  active: boolean;
}

export const WHATSAPP: string = import.meta.env.VITE_WHATSAPP || '';

export const money = (p: Pick<Product, 'price' | 'currency'>) =>
  p.price > 0
    ? new Intl.NumberFormat('es-AR', { style: 'currency', currency: p.currency || 'USD', maximumFractionDigits: 0 }).format(p.price)
    : 'Consultar precio';

export const waLink = (text: string) =>
  WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : '/catalogo';
