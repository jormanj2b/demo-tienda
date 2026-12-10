export const LANGUAGE_KEY = 'jb_lang';
export const STATE_KEY = 'slow-clay-v1';

export const finishes = {
  oat: { es: 'Avena', en: 'Oat', color: '#C6AF8E' },
  sand: { es: 'Arena', en: 'Sand', color: '#A88661' },
  cream: { es: 'Crema moteada', en: 'Speckled cream', color: '#D9C8AC' },
  rust: { es: 'Óxido', en: 'Rust', color: '#AD5F45' },
  sage: { es: 'Salvia', en: 'Sage', color: '#7C8267' },
  night: { es: 'Noche', en: 'Midnight', color: '#43392F' },
  chalk: { es: 'Cal', en: 'Chalk', color: '#E5DECD' },
};

export const categories = {
  all: { es: 'Todo', en: 'All' },
  mugs: { es: 'Tazas', en: 'Mugs' },
  bowls: { es: 'Cuencos', en: 'Bowls' },
  plates: { es: 'Platos', en: 'Plates' },
  vases: { es: 'Floreros', en: 'Vases' },
  kitchen: { es: 'Accesorios', en: 'Accessories' },
};

const products = [
  { id: 'taza-avena', batch: 'CL-08', es: 'Taza de Gres Natural', en: 'Natural Stoneware Mug',
    category: 'mugs', price: 34, stock: 9, photo: 'taza-800.webp', glazes: ['oat', 'sand'], photos: { sand: 'taza-arena-800.svg' } },
  { id: 'bowl-noche', batch: 'CL-22', es: 'Cuenco Noche', en: 'Midnight Bowl',
    category: 'bowls', price: 58, stock: 3, photo: 'bowl-800.webp', glazes: ['night'] },
  { id: 'plato-oxido', batch: 'CL-43', es: 'Plato Óxido', en: 'Rust Dinner Plate',
    category: 'plates', price: 42, stock: 6, photo: 'plato-800.webp', glazes: ['rust'] },
  { id: 'florero-semilla', batch: 'CL-15', es: 'Florero Semilla', en: 'Seed Vase',
    category: 'vases', price: 38, stock: 4, photo: 'jarron-800.webp', glazes: ['cream'] },
  { id: 'set-espresso', batch: 'CL-19', es: 'Juego de Tazas Salvia', en: 'Sage Espresso Cup Set',
    category: 'mugs', price: 46, stock: 7, photo: 'espresso-800.webp', glazes: ['sage', 'oat'], photos: { oat: 'espresso-avena-800.svg' } },
  { id: 'aceitera-cal', batch: 'CL-02', es: 'Aceitera Cal', en: 'Chalk Oil Cruet',
    category: 'kitchen', price: 36, stock: 8, photo: 'aceitera-800.webp', glazes: ['chalk'] },
];

export const statuses = {
  new: { es: 'Pendiente', en: 'Pending' },
  firing: { es: 'En horno', en: 'In the kiln' },
  packing: { es: 'Preparando', en: 'Preparing' },
  ready: { es: 'Listo', en: 'Ready' },
  sent: { es: 'Enviado', en: 'Shipped' },
  cancelled: { es: 'Cancelado', en: 'Cancelled' },
};

export function readStorage(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}

export function readLanguage() {
  const query = new URLSearchParams(location.search).get('lang');
  const route = document.documentElement.dataset.locale === 'en' ? 'en' : null;
  return [query, route, readStorage(LANGUAGE_KEY), readStorage('jb_site_lang')].find(value => value === 'es' || value === 'en') || 'es';
}

function migrate() {
  let old = {};
  try { old = JSON.parse(readStorage('barro-lento-v6')) || {}; }
  catch { /* Start with the default collection. */ }
  const imported = products.map(product => {
    const entry = old.inventory?.[product.id];
    const price = Number.isFinite(entry?.price) && entry.price > 0 ? entry.price : product.price;
    const stock = Number.isInteger(entry?.stock) && entry.stock >= 0 ? entry.stock : product.stock;
    return { ...product, price, stock, enabled: true };
  });
  const item = line => {
    const product = imported.find(p => p.id === line?.id);
    const glaze = product?.glazes[line?.variant];
    if (!glaze || !Number.isInteger(line.q) || line.q < 1) return null;
    return { id: line.id, glaze, quantity: line.q };
  };
  return {
    products: imported,
    cart: (Array.isArray(old.cart) ? old.cart : []).map(item).filter(Boolean),
    favorites: Array.isArray(old.favorites) ? old.favorites : [],
    note: '',
    delivery: 'pickup',
    orders: (Array.isArray(old.orders) ? old.orders : []).filter(order => statuses[order?.status] && Array.isArray(order.items)).map(order => ({
      ...order,
      note: '',
      items: order.items.flatMap(line => {
        const value = item(line);
        if (!value) return [];
        const product = imported.find(p => p.id === value.id);
        return [{ ...value, price: line.price, es: product.es, en: product.en, batch: product.batch }];
      }),
    })),
  };
}

export function loadState() {
  try {
    const state = JSON.parse(readStorage(STATE_KEY));
    if (Array.isArray(state?.products) && Array.isArray(state.cart) && Array.isArray(state.orders)) return state;
  } catch { /* Try the previous schema. */ }
  return migrate();
}

export function productPhoto(product, glaze) {
  const photo = product.photos?.[glaze] || product.photo;
  if (/^https?:\/\//i.test(photo)) return photo;
  return new URL(`./img/${photo}`, import.meta.url).href;
}

export function cartDetails(state) {
  return state.cart.map(line => {
    const product = state.products.find(p => p.id === line.id);
    return { ...line, product, price: product?.price || 0 };
  }).filter(line => line.product);
}

export function canFulfill(state) {
  const lines = cartDetails(state);
  return lines.length === state.cart.length && lines.every(line =>
    line.product.enabled && line.product.glazes.includes(line.glaze)
    && countProduct(state, line.id) <= line.product.stock);
}

export const countProduct = (state, id) => state.cart.reduce((sum, row) => sum + (row.id === id ? row.quantity : 0), 0);
export const subtotal = lines => Math.round(lines.reduce((sum, line) => sum + line.quantity * line.price, 0) * 100) / 100;

// Locks serialize cart and inventory edits across tabs on the same origin.
export async function updateState(change) {
  const commit = () => {
    const state = loadState();
    if (change(state) === false) return false;
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  };
  return navigator.locks ? navigator.locks.request(STATE_KEY, commit) : commit();
}
