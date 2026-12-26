export interface Category { id: string; name: string; position: number; subs: string[] }
export interface Swatch { name: string; hex: string }
export interface Product {
  id: string; sku: string; name: string; category: string; sub: string;
  price: number; oldPrice: number; cost?: number; stock: number;
  description: string; specs: [string, string][]; colors: Swatch[];
  images: string[]; model: string; featured: boolean; active: boolean; createdAt: number;
}
export interface Settings {
  storeName: string; logo: string; whatsapp: string; email: string; instagram: string; notice: string;
  currency: 'USD' | 'ARS'; heroTitle: string; heroText: string; faq: { q: string; a: string }[];
}
export type Status = 'nuevo' | 'confirmado' | 'enviado' | 'entregado' | 'cancelado';
export interface OrderItem { id: string; sku: string; name: string; color: string; qty: number; price: number; cost: number }
export interface Order {
  id: string; number: number; createdAt: number; status: Status; name: string; phone: string; city: string;
  note: string; items: OrderItem[]; total: number; adminNote: string;
}
export interface Inquiry { id: string; createdAt: number; name: string; contact: string; text: string; read: boolean }
export interface Site { settings: Settings; categories: Category[]; products: Product[] }
export interface Panel extends Site { orders: Order[]; inquiries: Inquiry[] }
export interface Punto { day: string; ventas: number; pedidos: number; visitas: number }
export type KpiKey = 'ventas' | 'ganancia' | 'pedidos' | 'ticket' | 'visitas' | 'conversion';
export interface Metrics {
  days: number; desde: string; hasta: string;
  kpi: Record<KpiKey, { v: number; prev: number }>;
  serie: (Punto & { prev: Punto })[];
  embudo: [string, number][];
  categorias: { id: string; name: string; ventas: number }[];
  top: { id: string; name: string; unidades: number; ventas: number; ganancia: number; vistas: number }[];
  mirados: { id: string; vistas: number; unidades: number }[];
  busquedas: { q: string; n: number; vacias: number }[];
  momentos: number[][]; estados: Partial<Record<Status, number>>;
  ciudades: { name: string; n: number }[]; stockBajo: string[];
}
export interface NewOrder { name: string; phone: string; city: string; note: string; items: { id: string; qty: number; color: string }[] }

export interface Api {
  site(): Promise<Site>;
  order(b: NewOrder): Promise<{ number: number; total: number }>;
  inquiry(b: { name: string; contact: string; text: string }): Promise<unknown>;
  track(type: string, ref?: string): void;
  login(password: string): Promise<void>;
  logout(): void;
  logged(): boolean;
  panel(): Promise<Panel>;
  metrics(days: number): Promise<Metrics>;
  saveProduct(p: Partial<Product>, id?: string): Promise<Product>;
  removeProduct(id: string): Promise<unknown>;
  saveCategories(c: Partial<Category>[]): Promise<Category[]>;
  updateOrder(id: string, b: { status?: Status; adminNote?: string }): Promise<Order>;
  readInquiry(id: string, read: boolean): Promise<Inquiry>;
  saveSettings(s: Settings): Promise<Settings>;
  password(current: string, next: string): Promise<unknown>;
  upload(dataUrl: string): Promise<string>;
  samples(): Promise<unknown>;
  alerts(): Promise<{ clave: string; equipos: { nombre: string; alta: number; fin: string }[] }>;
  alertsOn(sub: PushSubscriptionJSON, nombre: string): Promise<unknown>;
  alertsOff(fin: string): Promise<unknown>;
  alertsTest(fin: string): Promise<unknown>;
}
