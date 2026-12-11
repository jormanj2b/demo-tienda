import {
  LANGUAGE_KEY, STATE_KEY, readLanguage, loadState, updateState, finishes, categories, statuses,
  cartDetails, canFulfill, countProduct, subtotal, productPhoto,
} from './slow-clay-state.js';
import { emblem, bag, whatsApp, exposureLines, drawing } from './slow-clay-art.js';

const app = document.querySelector('#app');
const admin = document.body.dataset.page === 'admin';
const base = new URL('./', import.meta.url);
const cartHash = location.hash === '#carrito';
const variant = new Map();
const $ = (selector, root = app) => root.querySelector(selector);
const money = value => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 2, minimumFractionDigits: 2,
}).format(value);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);
const asset = file => new URL(file, base).href;
const t = (es, en) => lang === 'en' ? en : es;
const local = value => value[lang];
const link = (path = '') => `${new URL(path, base).pathname}?lang=${lang}`;
const brand = () => t('Cerámica de gres', 'Stoneware ceramics');
const arrow = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6"/></svg>';
const closeIcon = '<span aria-hidden="true">×</span>';
const assetImage = (product, glaze) => esc(productPhoto(product, glaze));
const statusOf = product => product.enabled && product.stock > 0;
const stockText = product => statusOf(product) ? t('Disponible', 'Available') : t('Agotado', 'Sold out');
const num = (value, max) => Math.max(0, Math.min(Number(value) || 0, max));
const phone = document.querySelector('meta[name="slow-clay-whatsapp"]')?.content.replace(/\D/g, '') || '';

let lang = readLanguage();
let category = 'all';
let adminTab = 'inventory';
let state = loadState();
let toastTimer;
let processObserver;
let cartTrigger;
let noteDraft = state.note;
let edition;
let catalogQuery = '';
let catalogSort = 'default';
let favoritesOnly = false;
let orderConfirmation = '';
let toastCopy;

function recordLanguage() {
  try { localStorage.setItem(LANGUAGE_KEY, lang); }
  catch { /* The current route still retains the language. */ }
}
recordLanguage();

function switchLanguage(next) {
  if (next === lang) return;
  const url = new URL(location.href);
  url.searchParams.set('lang', next);
  history.replaceState(null, '', url);
  recordAndRender(next);
}

function recordAndRender(next, persist = true) {
  const cartOpen = $('#cart')?.open;
  const active = document.activeElement?.dataset.lang;
  lang = next;
  if (persist) recordLanguage();
  render();
  if (cartOpen) openCart();
  if (active) $(`[data-lang="${active}"]`)?.focus();
}

function languages() {
  return `<div class="languages" role="group" aria-label="${t('Idioma', 'Language')}">
    ${['es', 'en'].map(value => `<button type="button" data-lang="${value}" aria-pressed="${value === lang}">${value.toUpperCase()}</button>`).join('')}
  </div>`;
}

function logo() {
  return `<a class="logo" href="${link()}">${emblem}<span><strong>SLOW CLAY <i aria-hidden="true">·</i> ${brand()}</strong>
    <small>${t('Estudio de autor · Little Havana, Miami', 'Independent studio · Little Havana, Miami')}</small></span></a>`;
}

function header() {
  return `<a class="skip" href="#main">${t('Saltar al contenido', 'Skip to content')}</a>
  <header class="top"><div class="wrap top-inner">
    ${logo()}
    <div class="top-mark">${emblem}</div>
    ${admin ? `<p class="top-management">${t('Gestión del estudio', 'Studio management')}</p>`
      : `<nav class="top-nav" aria-label="${t('Principal', 'Main navigation')}">
      <a href="#tienda">${t('Colección', 'Collection')}</a>
      <a href="#proceso">${t('El proceso', 'The process')}</a>
      <a href="#envios">${t('Envíos', 'Shipping')}</a>
      <a href="#estudio">${t('Contacto', 'Contact')}</a>
    </nav>`}
    <div class="top-actions">
      ${languages()}
      ${admin ? `<a class="header-button" href="${link()}">${t('Ver tienda', 'View storefront')} ${arrow}</a>`
      : `<button class="header-button" id="cart-open" type="button" aria-haspopup="dialog">${bag}<span>${t('Carrito', 'Cart')} (<span id="cart-count">0</span>)</span></button>`}
    </div>
  </div></header>`;
}

function footer() {
  return `<footer id="estudio" class="footer"><div class="wrap footer-content">
    ${logo()}
    <p>Little Havana, Miami, FL</p>
    <p>${t('Martes a sábado · Con cita previa', 'Tuesday to Saturday · By appointment')}</p>
    <nav class="footer-links" aria-label="${t('Información del estudio', 'Studio information')}">
      <a href="${asset(t('privacidad.html', 'en/privacy.html'))}">${t('Política de privacidad', 'Privacy policy')}</a>
      ${admin ? '' : `<a href="#envios">${t('Envíos y devoluciones', 'Shipping and returns')}</a>`}
      <a href="${admin ? link() : link('gestion.html')}">${admin ? t('Ver tienda', 'View storefront') : t('Panel de gestión', 'Management panel')}</a>
    </nav>
  </div><div class="wrap footer-bottom"><span>© ${new Date().getFullYear()} SLOW CLAY</span><a href="${lang === 'en' ? '/en/' : '/'}">JB Studios ${arrow}</a><span>${t('Tienda de demostración', 'Demo storefront')}</span></div></footer>`;
}

function hero() {
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-visual"><picture><source type="image/avif" srcset="${asset('img/solar-cyanotype.avif')}"><img src="${asset('img/solar-cyanotype.webp')}" alt="" width="1983" height="793" fetchpriority="high"></picture>${exposureLines}</div>
    <div class="wrap hero-wrap">
      <div class="hero-copy">
        <p class="eyebrow hero-eyebrow">${t('MÉTODO SOLAR · HORNO DE GRES A 1240 °C', 'SOLAR PROCESS · FIRED AT 1240 °C')}</p>
        <h1 id="hero-title">${t('Luz, mineral y torno.', 'Light, mineral, and wheel.')}</h1>
        <p class="hero-lead">${t('Piezas utilitarias de gres torneadas a mano, reveladas por el sol y cocidas en Little Havana, Miami.', 'Functional stoneware, thrown by hand, developed in sunlight, and fired in Little Havana, Miami.')}</p>
        <div class="hero-actions"><a class="button hero-button" href="#tienda">${t('Explorar piezas', 'Explore pieces')} ${arrow}</a>
          <a class="secondary hero-button" href="#proceso">${t('Conocer el proceso', 'See the process')}</a></div>
      </div>
    </div>
  </section>`;
}

function process() {
  const figures = [
    ['jar', t('Jarra de autor', 'Studio pitcher'), 'H: 210 mm · V: 1.2 L · Ø: 115 mm', t('El asa se une a mano después de tornear el cuerpo.', 'The handle is joined by hand after the body is thrown.')],
    ['vase', t('Florero de gres', 'Stoneware vase'), 'Ø: 90 mm', t('El cuello estrecho sostiene una sola rama.', 'The narrow neck supports a single stem.')],
    ['wire', t('Hilo de corte', 'Cutting wire'), '', t('Separa la pieza del plato del torno.', 'Releases the piece from the wheel head.')],
    ['rib', t('Desbastador', 'Trimming rib'), '', t('Afina el perfil y retira el exceso de arcilla.', 'Refines the profile and removes excess clay.')],
    ['tool', t('Esteca de madera', 'Wooden modeling tool'), '', t('Define bordes y detalles mientras la arcilla está húmeda.', 'Shapes rims and details while the clay is damp.')],
  ];
  return `<section id="proceso" class="process"><div class="wrap">
    <h2 class="section-label" id="taller">${t('El proceso lento', 'The slow process')}</h2>
    <div class="process-grid">
      <div class="blueprint running">
        <div class="blueprint-grid">${figures.map(([type, label, size, detail], index) =>
          `<button type="button" class="diagram diagram-${type}" data-diagram="${index}" aria-pressed="false" data-detail="${esc(detail)}">
            ${drawing(type)}<strong>${label}</strong>${size ? `<small>${size}</small>` : ''}</button>`).join('')}
        </div>
        <p class="diagram-detail" role="status">${t('Selecciona un dibujo para conocer su función.', 'Select a drawing to learn how it is used.')}</p>
      </div>
      <figure class="studio-photo paper"><div class="mat"><img src="${asset('img/slow-clay-wheel.webp')}" width="1774" height="887" alt="${t('Una alfarera da forma a un cuenco de arcilla en el torno', 'A potter shapes a clay bowl on the wheel')}" loading="lazy"></div>
        <figcaption>${t('MODELADO EN TORNO · EL ARTE DE LA ARCILLA HECHA A MANO', 'WHEEL THROWING · THE ART OF SHAPING CLAY BY HAND')}</figcaption>
      </figure>
    </div>
  </div></section>`;
}

function storefront() {
  return `<div class="store-sheet">${header()}<main id="main">${hero()}
  <section class="collection" id="tienda" aria-labelledby="collection-title"><div class="wrap">
    <div class="collection-head"><h2 class="section-label" id="collection-title">${t('La colección de hoy', 'Today’s collection')}</h2>
      <p class="collection-intro">${t('Cerámica utilitaria de gres moldeada en torno.', 'Functional stoneware shaped on the wheel.')}</p>
    </div>
    <div class="catalog-bar"><div id="filters" class="filters" role="group" aria-label="${t('Categorías', 'Categories')}"></div>
      <details class="catalog-tools"><summary>${t('Buscar y ordenar', 'Search and sort')}</summary><div>
        <label>${t('Buscar', 'Search')} <input type="search" id="catalog-search" value="${esc(catalogQuery)}" placeholder="${t('Nombre o lote', 'Name or batch')}"></label>
        <label>${t('Ordenar', 'Sort')} <select id="catalog-sort">
          ${option('default', t('Colección', 'Collection'), catalogSort)}${option('asc', t('Menor precio', 'Lowest price'), catalogSort)}${option('desc', t('Mayor precio', 'Highest price'), catalogSort)}
        </select></label>
        <button type="button" id="favorites" class="secondary" aria-pressed="${favoritesOnly}">${t('Mis favoritos', 'My favorites')}</button>
      </div></details>
    </div>
    <ul class="product-grid" id="products"></ul>
  </div></section>
  ${process()}
  <section class="shipping" id="envios"><div class="wrap shipping-grid">
    <h2>${t('Envíos y devoluciones', 'Shipping and returns')}</h2>
    <p>${t('Envío por $9 a todo EE. UU., gratis desde $120. También puedes recoger tu pedido en el estudio.', 'Shipping anywhere in the US for $9, free on orders of $120 or more. Studio pickup is also available.')}</p>
    <p>${t('Aceptamos devoluciones de piezas sin usar en un plazo de 30 días. Si una pieza llega rota, avísanos en 48 horas.', 'Return unused pieces within 30 days. If a piece arrives damaged, let us know within 48 hours.')}</p>
  </div></section></main></div>${footer()}
  <a id="studio-whatsapp" class="wa-pill" target="_blank" rel="noopener noreferrer" aria-label="${t('Contactar al estudio por WhatsApp', 'Contact the studio on WhatsApp')}">${whatsApp}<span>${t('WA · ESTUDIO', 'WA · STUDIO')}</span><i></i></a>
  <dialog id="cart" class="drawer" aria-labelledby="cart-title">
    <div class="drawer-inner paper"><div class="drawer-head"><h2 id="cart-title">${t('Tu carrito', 'Your cart')}</h2>
      <button type="button" class="close" id="cart-close" aria-label="${t('Cerrar carrito', 'Close cart')}">${closeIcon}</button></div>
      <div id="cart-lines" class="cart-lines"></div>
      <div id="cart-options" class="cart-options">
        <div class="cart-total"><span>${t('Subtotal', 'Subtotal')}</span><strong id="cart-subtotal"></strong></div>
        <label for="delivery">${t('Entrega', 'Delivery')}</label>
        <select id="delivery">${option('pickup', t('Recogida en el estudio', 'Studio pickup'), state.delivery)}${option('shipping', t('Envío', 'Shipping'), state.delivery)}</select>
        <p id="cart-shipping" class="muted"></p>
        <label for="order-note">${t('Nota de entrega o recogida', 'Delivery or pickup note')}</label>
        <textarea id="order-note" rows="2" maxlength="400" placeholder="${t('Horario, instrucciones u otros detalles', 'Timing, instructions, or other details')}">${esc(noteDraft)}</textarea>
        <p id="cart-warning" role="status" class="muted"></p>
        <button type="button" id="confirm-order" class="button">${t('Confirmar pedido en tienda', 'Confirm order with the store')} ${arrow}</button>
        <a id="cart-whatsapp" class="secondary" target="_blank" rel="noopener noreferrer">${whatsApp}${t('Pedir por WhatsApp', 'Order on WhatsApp')}</a>
      </div>
    </div>
  </dialog>`;
}

function option(value, label, selected) {
  return `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
}

function swatch(key, selected = false, interactive = false) {
  const label = local(finishes[key]);
  return interactive
    ? `<button class="swatch" type="button" data-finish="${key}" title="${label}" aria-label="${label}" aria-pressed="${selected}"></button>`
    : `<span class="swatch" data-finish="${key}" aria-hidden="true"></span>`;
}

function renderCatalog() {
  const activeFilter = document.activeElement?.dataset.category;
  $('#filters').innerHTML = Object.entries(categories).filter(([key]) => key !== 'kitchen')
    .map(([key, value]) => `<button type="button" data-category="${key}" aria-pressed="${category === key}">${local(value)}</button>`).join('');
  if (activeFilter) $(`[data-category="${activeFilter}"]`)?.focus();
  const term = catalogQuery.trim().toLocaleLowerCase(lang);
  const products = state.products.filter(p => (category === 'all' || p.category === category)
    && (!favoritesOnly || state.favorites?.includes(p.id)) && `${local(p)} ${p.batch}`.toLocaleLowerCase(lang).includes(term));
  if (catalogSort !== 'default') products.sort((a, b) => catalogSort === 'asc' ? a.price - b.price : b.price - a.price);
  $('#products').innerHTML = products.map((p, index) => {
    const glaze = p.glazes.includes(variant.get(p.id)) ? variant.get(p.id) : p.glazes[0];
    const available = statusOf(p) && countProduct(state, p.id) < p.stock;
    const fav = state.favorites?.includes(p.id) || false;
    return `<li class="product paper" data-product="${esc(p.id)}" id="${esc(p.id)}">
      <div class="mat product-mat"><img src="${assetImage(p, glaze)}" width="800" height="800" alt="${esc(local(p))}" ${index > 2 ? 'loading="lazy"' : ''}>
        <button type="button" class="favorite" data-favorite aria-label="${t('Favorito', 'Favorite')} · ${esc(local(p))}" aria-pressed="${fav}">${fav ? '♥' : '♡'}</button>
      </div>
      <div class="product-copy"><h3>${esc(local(p))}</h3>
        <div class="product-glaze"><p class="batch">${t('LOTE', 'BATCH')} ${esc(p.batch)}</p>
        <div class="swatches" role="group" aria-label="${t('Esmaltes', 'Glazes')}">${p.glazes.map(key => swatch(key, key === glaze, true)).join('')}</div></div>
        <div class="product-bottom"><strong class="price">${money(p.price)}</strong><button type="button" data-add class="button add" ${available ? '' : 'disabled'}>${available ? t('+ Añadir', '+ Add') : statusOf(p) ? t('En carrito', 'In cart') : t('Agotado', 'Sold out')}</button></div>
      </div>
    </li>`;
  }).join('') || `<li class="empty-catalog">${t('No hay piezas que coincidan con tu búsqueda.', 'No pieces match your search.')}</li>`;
}

function selectGlaze(card, key) {
  const product = state.products.find(p => p.id === card.dataset.product);
  if (!product?.glazes.includes(key)) return;
  variant.set(product.id, key);
  for (const button of card.querySelectorAll('[data-finish]')) {
    button.setAttribute('aria-pressed', String(button.dataset.finish === key));
  }
  $('img', card).src = productPhoto(product, key);
}

function whatsappLink(lines) {
  const note = noteDraft?.trim();
  const intro = lines.length ? t('Hola, SLOW CLAY. Me gustaría hacer este pedido:', 'Hi SLOW CLAY, I’d like to place this order:')
    : t('Hola, SLOW CLAY. Me gustaría saber más sobre la colección.', 'Hi SLOW CLAY, I’d like to know more about the collection.');
  const text = [intro];
  if (lines.length) {
    for (const line of lines) text.push(`• ${line.quantity} × ${local(line.product)} (${local(finishes[line.glaze])}, ${t('lote', 'batch')} ${line.product.batch}) — ${money(line.quantity * line.price)}`);
    text.push(`${t('Subtotal', 'Subtotal')}: ${money(subtotal(lines))}`);
    text.push(`${t('Entrega', 'Delivery')}: ${state.delivery === 'shipping' ? t('Envío', 'Shipping') : t('Recogida', 'Pickup')}`);
    if (note) text.push(`${t('Nota', 'Note')}: ${note}`);
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(text.join('\n'))}`;
}

function updateWhatsApp(lines = cartDetails(state)) {
  $('#studio-whatsapp').href = whatsappLink(lines);
  const checkout = $('#cart-whatsapp');
  const valid = canFulfill(state);
  if (valid) checkout.href = whatsappLink(lines);
  else checkout.removeAttribute('href');
  checkout.setAttribute('aria-disabled', String(!valid));
}

function openCart() {
  cartTrigger = document.activeElement;
  renderCart();
  if (!$('#cart').open) $('#cart').showModal();
  document.body.classList.add('drawer-open');
}

function renderCart() {
  const cart = $('#cart');
  const focusLine = cart.contains(document.activeElement) && document.activeElement.closest('[data-line]');
  const focusAction = focusLine && document.activeElement.dataset.lineAction;
  const lines = cartDetails(state);
  const total = subtotal(lines);
  const valid = canFulfill(state);
  $('#cart-count').textContent = lines.reduce((sum, line) => sum + line.quantity, 0);
  $('#cart-lines').innerHTML = lines.map((line, index) => `<article class="cart-line" data-line="${index}">
      <img src="${assetImage(line.product, line.glaze)}" width="76" height="76" alt="">
      <div><h3>${esc(local(line.product))}</h3><p class="cart-glaze">${swatch(line.glaze)} ${local(finishes[line.glaze])}</p>
      <strong>${money(line.price * line.quantity)}</strong></div>
      <div class="cart-line-actions"><div class="stepper">
        <button data-line-action="less" aria-label="${t('Reducir cantidad', 'Decrease quantity')}" ${line.quantity <= 1 ? 'disabled' : ''}>−</button>
        <span>${line.quantity}</span><button data-line-action="more" aria-label="${t('Aumentar cantidad', 'Increase quantity')}" ${statusOf(line.product) && countProduct(state, line.id) < line.product.stock ? '' : 'disabled'}>+</button>
      </div><button class="remove" type="button" data-line-action="remove">${t('Quitar', 'Remove')}</button></div>
    </article>`).join('') || `<p class="cart-empty" role="status">${orderConfirmation
      ? t(`Pedido ${esc(orderConfirmation)} confirmado.`, `Order ${esc(orderConfirmation)} confirmed.`)
      : t('Tu carrito está vacío.', 'Your cart is empty.')}</p>`;
  $('#cart-options').hidden = !lines.length;
  $('#cart-subtotal').textContent = money(total);
  $('#delivery').value = state.delivery;
  $('#cart-shipping').textContent = state.delivery === 'shipping'
    ? total >= 120 ? t('Envío gratis', 'Free shipping') : t('Envío: $9', 'Shipping: $9')
    : '';
  $('#confirm-order').disabled = !valid;
  $('#cart-warning').textContent = valid ? '' : t('El inventario cambió. Ajusta o elimina las piezas no disponibles.', 'Inventory changed. Adjust or remove any unavailable items.');
  updateWhatsApp(lines);
  const focus = focusLine && $(`[data-line="${focusLine.dataset.line}"] [data-line-action="${focusAction}"]:enabled`, cart);
  if (focusLine) (focus || $('#cart-close')).focus();
}

async function commit(change, success) {
  try {
    const applied = await updateState(change);
    state = loadState();
    if (!admin && document.activeElement !== $('#order-note')) {
      noteDraft = state.note;
      $('#order-note').value = noteDraft;
    }
    refresh();
    if (applied && success) announce(...success);
    if (!applied) announce('No se pudo aplicar el cambio. Revisa la disponibilidad.', 'The change could not be applied. Check availability.');
    return applied;
  } catch {
    announce('No se pudo guardar. Revisa el almacenamiento de tu navegador.', 'Could not save. Check your browser storage settings.');
    return false;
  }
}

function announce(es, en) {
  clearTimeout(toastTimer);
  toastCopy = [es, en];
  const toast = $('#toast');
  toast.textContent = t(es, en);
  toast.hidden = false;
  toastTimer = setTimeout(() => {
    toastCopy = null;
    $('#toast').hidden = true;
  }, 3500);
}

function addToCart(id) {
  const glaze = variant.get(id);
  orderConfirmation = '';
  commit(current => {
    const product = current.products.find(p => p.id === id);
    if (!product || !statusOf(product) || countProduct(current, id) >= product.stock) return false;
    const selected = product.glazes.includes(glaze) ? glaze : product.glazes[0];
    const line = current.cart.find(row => row.id === id && row.glaze === selected);
    if (line) line.quantity++;
    else current.cart.push({ id, glaze: selected, quantity: 1 });
  }, ['Pieza añadida al carrito.', 'Piece added to your cart.']);
}

function changeLine(index, action) {
  const item = cartDetails(state)[index];
  if (!item) return;
  commit(current => {
    const line = current.cart.find(row => row.id === item.id && row.glaze === item.glaze);
    const product = current.products.find(p => p.id === item.id);
    if (!line || !product) return false;
    if (action === 'remove') current.cart = current.cart.filter(value => value !== line);
    if (action === 'less' && line.quantity > 1) line.quantity--;
    if (action === 'more' && statusOf(product) && countProduct(current, line.id) < product.stock) line.quantity++;
  });
}

async function placeOrder() {
  $('#confirm-order').disabled = true;
  const note = $('#order-note').value.trim();
  const delivery = $('#delivery').value;
  const id = 'SC-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  const applied = await commit(current => {
    if (!current.cart.length || !canFulfill(current)) return false;
    const lines = cartDetails(current);
    const sub = subtotal(lines);
    const shipping = delivery === 'shipping' && sub < 120 ? 9 : 0;
    current.orders.unshift({
      id, delivery, note, status: 'new', subtotal: sub, total: sub + shipping, created: new Date().toISOString(),
      items: lines.map(({ id: productId, glaze, quantity, product, price }) => {
        product.stock -= quantity;
        return { id: productId, glaze, quantity, es: product.es, en: product.en, batch: product.batch, price };
      }),
    });
    current.cart = [];
    current.note = '';
    current.delivery = delivery;
  });
  if (applied) {
    orderConfirmation = id;
    noteDraft = '';
    $('#order-note').value = '';
    renderCart();
    $('#cart-close').focus();
  } else renderCart();
}

function adminPage() {
  return `${header()}<div class="admin-layout">
    <aside class="admin-sidebar">
      <p class="eyebrow">${t('EL ESTUDIO', 'THE STUDIO')}</p>
      <nav aria-label="${t('Gestión del estudio', 'Studio management')}">
        <button type="button" data-admin-tab="inventory">${t('Catálogo', 'Catalog')}</button>
        <button type="button" data-admin-tab="orders">${t('Pedidos', 'Orders')}</button>
      </nav>
    </aside>
    <main id="main" class="admin-main">
      <div class="admin-heading"><p class="eyebrow"><span></span>${t('TALLER DE GRES', 'STONEWARE WORKSHOP')}</p>
        <h1>${t('Gestión del estudio', 'Studio management')}</h1>
        <p>${t('Panel de demostración. Los cambios se guardan en este navegador.', 'Demo dashboard. Changes are saved in this browser.')}</p>
      </div>
      <div id="admin-metrics" class="admin-metrics"></div>
      <div id="admin-content" class="paper admin-content"></div>
    </main></div>${footer()}
    <dialog id="product-editor" class="editor paper" aria-labelledby="edit-title"></dialog>`;
}

function renderAdmin() {
  for (const button of app.querySelectorAll('[data-admin-tab]')) {
    if (button.dataset.adminTab === adminTab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  const active = state.orders.filter(order => order.status !== 'cancelled');
  const metrics = [
    [t('Piezas disponibles', 'Available pieces'), state.products.filter(statusOf).length],
    [t('Unidades en stock', 'Units in stock'), state.products.reduce((sum, p) => sum + p.stock, 0)],
    [t('Pedidos pendientes', 'Pending orders'), state.orders.filter(order => order.status === 'new').length],
    [t('Importe de pedidos', 'Order value'), money(active.reduce((sum, order) => sum + order.total, 0))],
  ];
  $('#admin-metrics').innerHTML = metrics.map(([label, value]) => `<div class="paper metric"><span>${label}</span><strong>${value}</strong></div>`).join('');
  const list = $('#admin-content');
  const focusedProduct = document.activeElement?.closest('[data-product-row]')?.dataset.productRow;
  const focusedAction = document.activeElement?.dataset.edit !== undefined ? '[data-edit]' : '[data-toggle]';
  const focusedOrder = document.activeElement?.dataset.order;
  list.innerHTML = adminTab === 'inventory' ? inventory() : orders();
  if (focusedProduct) Array.from(list.querySelectorAll('[data-product-row]')).find(row => row.dataset.productRow === focusedProduct)?.querySelector(focusedAction)?.focus();
  if (focusedOrder) Array.from(list.querySelectorAll('[data-order]')).find(select => select.dataset.order === focusedOrder)?.focus();
}

function inventory() {
  return `<div class="admin-panel-head"><div><h2>${t('Catálogo', 'Catalog')}</h2>
    <p>${t('Gestiona las piezas, los precios y las existencias de la tienda.', 'Manage the storefront’s pieces, prices, and stock.')}</p></div>
    <button type="button" class="button" data-create>${t('+ Nueva pieza', '+ New piece')}</button></div>
    <div class="table-wrap"><table><thead><tr>
      <th>${t('Pieza', 'Piece')}</th><th>${t('Lote', 'Batch')}</th><th>${t('Categoría', 'Category')}</th>
      <th>${t('Precio', 'Price')}</th><th>${t('Stock', 'Stock')}</th><th>${t('Estado', 'Status')}</th><th>${t('Acciones', 'Actions')}</th>
    </tr></thead><tbody>${state.products.map(p => `<tr data-product-row="${esc(p.id)}">
      <td><div class="admin-product"><img src="${assetImage(p)}" width="48" height="48" alt=""><strong>${esc(local(p))}</strong></div></td>
      <td>${esc(p.batch)}</td><td>${local(categories[p.category])}</td><td>${money(p.price)}</td><td>${p.stock}</td>
      <td><span class="stock-status" data-available="${statusOf(p)}">${stockText(p)}</span></td>
      <td><div class="row-actions"><button type="button" data-edit class="secondary">${t('Editar', 'Edit')}</button>
        <button type="button" data-toggle class="secondary" ${p.stock ? '' : 'disabled'}>${p.enabled && p.stock ? t('Marcar agotado', 'Mark sold out') : t('Activar', 'Enable')}</button></div></td>
    </tr>`).join('')}</tbody></table></div>`;
}

function orders() {
  return `<div class="admin-panel-head"><div><h2>${t('Pedidos', 'Orders')}</h2>
    <p>${t('Consulta los pedidos de la tienda y actualiza su estado.', 'Review storefront orders and update their status.')}</p></div>
    <div class="row-actions"><button type="button" class="secondary" id="export" ${state.orders.length ? '' : 'disabled'}>${t('Exportar CSV', 'Export CSV')}</button>
    <button type="button" class="secondary" id="print">${t('Imprimir / PDF', 'Print / PDF')}</button></div></div>
    ${state.orders.length ? `<div class="table-wrap"><table><thead><tr>
      <th>${t('Pedido', 'Order')}</th><th>${t('Piezas', 'Pieces')}</th><th>${t('Entrega', 'Delivery')}</th>
      <th>${t('Total', 'Total')}</th><th>${t('Estado', 'Status')}</th></tr></thead><tbody>
      ${state.orders.map(order => `<tr><td><strong>${esc(order.id)}</strong>${order.created ? `<small>${new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(order.created))}</small>` : ''}</td>
        <td>${order.items.map(item => `<span class="order-item">${item.quantity} × ${esc(local(item))} <small>· ${esc(local(finishes[item.glaze]))}</small></span>`).join('')}</td>
        <td>${order.delivery === 'shipping' ? t('Envío', 'Shipping') : t('Recogida', 'Pickup')}${order.note ? `<small class="order-note">${esc(order.note)}</small>` : ''}</td>
        <td>${money(order.total)}</td>
        <td><select data-order="${esc(order.id)}" aria-label="${t('Estado del pedido', 'Order status')} ${esc(order.id)}" ${order.status === 'cancelled' ? 'disabled' : ''}>
          ${Object.entries(statuses).map(([key, label]) => option(key, local(label), order.status)).join('')}</select></td>
      </tr>`).join('')}
      </tbody></table></div>` : `<p class="admin-empty">${t('Los pedidos confirmados en la tienda aparecerán aquí.', 'Orders confirmed in the storefront will appear here.')}</p>`}
    ${state.orders.length ? sales() : ''}`;
}

function sales() {
  const records = state.orders.filter(order => order.status !== 'cancelled').flatMap(order => order.items);
  const rows = state.products.map(product => [product, records.filter(item => item.id === product.id).reduce((sum, item) => sum + item.quantity, 0)]).filter(([, quantity]) => quantity > 0);
  if (!rows.length) return '';
  return `<section class="sales"><h3>${t('Ventas por pieza', 'Sales by piece')}</h3><ul>${rows.map(([product, quantity]) => `<li><span>${esc(local(product))}</span><progress value="${quantity}" max="${Math.max(...rows.map(([, value]) => value))}" aria-label="${esc(local(product))}"></progress><strong>${quantity}</strong></li>`).join('')}</ul></section>`;
}

function field(label, name, value, attrs = '') {
  return `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
}

function openEditor(product) {
  edition = product;
  const dialog = $('#product-editor');
  dialog.innerHTML = `<form id="edit-form">
    <div class="drawer-head"><h2 id="edit-title">${product ? t('Editar pieza', 'Edit piece') : t('Nueva pieza', 'New piece')}</h2>
      <button type="button" data-editor-close class="close" aria-label="${t('Cerrar', 'Close')}">${closeIcon}</button></div>
    <div class="editor-fields">
    ${field(t('Nombre en español', 'Spanish name'), 'es', product?.es, 'required maxlength="80" lang="es"')}
    ${field(t('Nombre en inglés', 'English name'), 'en', product?.en, 'required maxlength="80" lang="en"')}
    ${field(t('Código de lote', 'Batch code'), 'batch', product?.batch, 'required maxlength="20" placeholder="CL-00"')}
    <label>${t('Categoría', 'Category')}<select name="category">
      ${Object.entries(categories).filter(([key]) => key !== 'all').map(([key, label]) => option(key, local(label), product?.category)).join('')}</select></label>
    ${field(t('Precio (USD)', 'Price (USD)'), 'price', product?.price, 'required type="number" min="0.01" max="10000" step="0.01"')}
    ${field(t('Unidades en stock', 'Units in stock'), 'stock', product?.stock, 'required type="number" min="0" max="999" step="1"')}
    <div class="editor-wide">${field(t('URL de la foto', 'Photo URL'), 'photo', /^https?:/i.test(product?.photo || '') ? product.photo : '', 'type="url" maxlength="512" placeholder="https://"')}
      <small class="muted">${t('Deja el campo vacío para conservar la foto actual o usar la imagen de muestra.', 'Leave this blank to keep the current photo or use the sample image.')}</small></div>
    <fieldset class="editor-wide"><legend>${t('Esmaltes', 'Glazes')}</legend><div class="finish-options">
      ${Object.entries(finishes).map(([key, label]) => `<label><input type="checkbox" name="glaze" value="${key}" ${(product?.glazes || ['oat']).includes(key) ? 'checked' : ''}>${swatch(key)}${local(label)}</label>`).join('')}
    </div></fieldset>
    <label class="editor-wide check"><input name="enabled" type="checkbox" ${product?.enabled === false ? '' : 'checked'}>${t('Disponible en la tienda', 'Available in the storefront')}</label>
    </div>
    <p id="edit-error" class="muted" role="status"></p>
    <div class="editor-actions"><button class="secondary" type="button" data-editor-close>${t('Cancelar', 'Cancel')}</button>
    <button class="button" type="submit">${t('Guardar pieza', 'Save piece')}</button></div>
  </form>`;
  dialog.showModal();
}

async function saveEditor(form) {
  const fields = new FormData(form);
  const get = key => fields.get(key).trim();
  const patch = {
    es: get('es'), en: get('en'), batch: get('batch').toUpperCase(), category: get('category'),
    price: num(get('price'), 10000), stock: num(get('stock'), 999),
    glazes: fields.getAll('glaze'), enabled: fields.has('enabled'),
  };
  const photo = get('photo');
  const error = $('#edit-error');
  if (!patch.es || !patch.en || !patch.batch || !patch.glazes.length || (photo && !photo.startsWith('https://'))) {
    error.textContent = t('Completa ambos nombres, el lote y al menos un esmalte. La foto debe usar HTTPS.', 'Enter both names, a batch code, and at least one glaze. Photos must use HTTPS.');
    return;
  }
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  const original = edition;
  let message = t('Comprueba que el código de lote sea único.', 'Make sure the batch code is unique.');
  const saved = await commit(current => {
    const existing = current.products.find(p => p.id === original?.id);
    const batch = existing && original.batch === patch.batch ? existing.batch : patch.batch;
    if (current.products.some(p => p.id !== original?.id && p.batch === batch)) return false;
    if (!existing) {
      current.products.push({ ...patch, id: crypto.randomUUID(), photo: photo || 'taza-800.webp' });
      return;
    }
    const changes = Object.fromEntries(Object.entries(patch).filter(([key, value]) =>
      JSON.stringify(value) !== JSON.stringify(original[key])));
    if (Object.hasOwn(changes, 'stock') && existing.stock !== original.stock) {
      message = t('El stock cambió mientras editabas. Vuelve a abrir la pieza.', 'Stock changed while you were editing. Reopen the piece.');
      return false;
    }
    if (photo && photo !== original.photo) Object.assign(changes, { photo, photos: {} });
    Object.assign(existing, changes);
  }, ['Pieza guardada.', 'Piece saved.']);
  if (saved) $('#product-editor').close();
  else {
    error.textContent = message;
    submit.disabled = false;
  }
}

function setOrderStatus(id, next) {
  if (next === 'cancelled' && !confirm(t('¿Cancelar este pedido y devolver las unidades al inventario?', 'Cancel this order and return its units to inventory?'))) {
    renderAdmin();
    return;
  }
  commit(current => {
    const order = current.orders.find(value => value.id === id);
    if (!order || order.status === 'cancelled') return false;
    if (next === 'cancelled') {
      for (const line of order.items) {
        const product = current.products.find(p => p.id === line.id);
        if (product) product.stock += line.quantity;
      }
    }
    order.status = next;
  });
}

function exportOrders() {
  const rows = [[t('Pedido', 'Order'), t('Estado', 'Status'), t('Entrega', 'Delivery'), t('Nota', 'Note'), t('Pieza', 'Piece'), t('Esmalte', 'Glaze'), t('Cantidad', 'Quantity'), t('Precio unitario USD', 'Unit price USD'), t('Total USD', 'Total USD')]];
  for (const order of state.orders) order.items.forEach((item, index) => rows.push([
    order.id, local(statuses[order.status]), order.delivery === 'pickup' ? t('Recogida', 'Pickup') : t('Envío', 'Shipping'),
    order.note, local(item), local(finishes[item.glaze]), item.quantity, item.price, index ? '' : order.total,
  ]));
  const csv = rows.map(row => row.map(value => {
    const text = String(value ?? '');
    const safe = /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
    return '"' + safe.replace(/"/g, '""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = t('slow-clay-pedidos.csv', 'slow-clay-orders.csv');
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function initProcess() {
  processObserver?.disconnect();
  if (!('IntersectionObserver' in window)) return;
  const blueprint = $('.blueprint');
  let hasBeenVisible = false;
  let wentOffscreen = false;
  processObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      if (!hasBeenVisible || wentOffscreen) {
        blueprint.classList.remove('running');
        void blueprint.offsetWidth;
        blueprint.classList.add('running');
      }
      hasBeenVisible = true;
    } else wentOffscreen = true;
  }, { threshold: .18 });
  processObserver.observe(blueprint);
}

function refresh() {
  if (admin) renderAdmin();
  else {
    const focus = document.activeElement?.closest('[data-product]');
    const selector = document.activeElement?.matches('[data-add]') ? '[data-add]' : '[data-favorite]';
    renderCatalog();
    if (focus) document.getElementById(focus.id)?.querySelector(selector)?.focus();
    renderCart();
  }
}

function render() {
  document.documentElement.lang = lang;
  document.title = admin ? t('Gestión del Estudio · SLOW CLAY', 'Studio Management · SLOW CLAY') : `SLOW CLAY · ${t('Cerámica de Gres', 'Stoneware Ceramics')}`;
  const ogTitle = $('meta[property="og:title"]', document);
  const ogImage = $('meta[property="og:image"]', document);
  if (ogTitle) ogTitle.content = document.title;
  if (ogImage) ogImage.content = `https://jormanbravo.com/img/previews/slow-clay-preview-${lang}.jpg`;
  app.innerHTML = `${admin ? adminPage() : storefront()}<p id="toast" class="toast" role="status" ${toastCopy ? '' : 'hidden'}>${toastCopy ? esc(t(...toastCopy)) : ''}</p>`;
  refresh();
  document.body.classList.remove('drawer-open');
  if (!admin) {
    initProcess();
    const cart = $('#cart');
    cart.addEventListener('close', () => {
      document.body.classList.remove('drawer-open');
      if (cartTrigger instanceof HTMLElement && cartTrigger !== document.body && !cart.contains(cartTrigger)) cartTrigger.focus();
    });
    cart.addEventListener('click', event => { if (event.target === cart) cart.close(); });
  }
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.lang) switchLanguage(button.dataset.lang);
  if (admin) {
    if (button.dataset.adminTab) {
      adminTab = button.dataset.adminTab;
      renderAdmin();
    }
    const id = button.closest('[data-product-row]')?.dataset.productRow;
    if (button.hasAttribute('data-create') || button.hasAttribute('data-edit')) openEditor(state.products.find(p => p.id === id));
    if (button.hasAttribute('data-toggle')) commit(current => {
      const product = current.products.find(p => p.id === id);
      if (product) product.enabled = !product.enabled;
    });
    if (button.hasAttribute('data-editor-close')) $('#product-editor').close();
    if (button.id === 'export') exportOrders();
    if (button.id === 'print') window.print();
    return;
  }
  if (button.id === 'cart-open') openCart();
  if (button.id === 'cart-close') $('#cart').close();
  if (button.id === 'confirm-order') placeOrder();
  if (button.dataset.category) {
    category = button.dataset.category;
    renderCatalog();
  }
  if (button.id === 'favorites') {
    favoritesOnly = !favoritesOnly;
    button.setAttribute('aria-pressed', String(favoritesOnly));
    renderCatalog();
  }
  const card = button.closest('[data-product]');
  if (card && button.dataset.finish) selectGlaze(card, button.dataset.finish);
  if (card && button.hasAttribute('data-add')) addToCart(card.dataset.product);
  if (card && button.hasAttribute('data-favorite')) commit(current => {
    const ids = new Set(current.favorites);
    const id = card.dataset.product;
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    current.favorites = [...ids];
  });
  if (button.dataset.lineAction) changeLine(Number(button.closest('[data-line]').dataset.line), button.dataset.lineAction);
  if (button.dataset.diagram) {
    for (const figure of app.querySelectorAll('.diagram')) figure.setAttribute('aria-pressed', String(figure === button));
    $('.diagram-detail').textContent = button.dataset.detail;
  }
});

app.addEventListener('submit', event => {
  if (event.target.id !== 'edit-form') return;
  event.preventDefault();
  saveEditor(event.target);
});

app.addEventListener('input', event => {
  const field = event.target;
  if (field.id === 'catalog-search') {
    catalogQuery = field.value;
    renderCatalog();
  }
  if (field.id === 'order-note') {
    noteDraft = field.value;
    updateWhatsApp();
    updateState(current => { current.note = field.value; }).catch(() => {});
  }
});

app.addEventListener('change', event => {
  const field = event.target;
  if (field.dataset.order) setOrderStatus(field.dataset.order, field.value);
  if (field.id === 'delivery') commit(current => { current.delivery = field.value; });
  if (field.id === 'catalog-sort') {
    catalogSort = field.value;
    renderCatalog();
  }
});

window.addEventListener('storage', event => {
  if (event.key === STATE_KEY || event.key === null) {
    state = loadState();
    if (!admin && document.activeElement !== $('#order-note')) {
      noteDraft = state.note;
      $('#order-note').value = noteDraft;
    }
    refresh();
  }
  if (event.key === LANGUAGE_KEY && (event.newValue === 'es' || event.newValue === 'en') && event.newValue !== lang) {
    recordAndRender(event.newValue, false);
  }
});

render();
if (!admin && cartHash) openCart();
