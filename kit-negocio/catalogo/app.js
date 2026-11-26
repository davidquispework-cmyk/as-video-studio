/* Catálogo Kairos Boutique: lee productos.json y pinta las prendas. Sin dependencias. */
let DATOS = { productos: [] };
const FILTRO = { busca: '', chip: 'Todo' };
const $ = s => document.querySelector(s);

function h(tag, props = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'clase') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  hijos.flat().forEach(x => x !== null && x !== undefined && x !== false
    && n.append(x instanceof Node ? x : document.createTextNode(String(x))));
  return n;
}

const soles = n => `${DATOS.moneda || 'S/'} ${Number(n).toFixed(2).replace('.', ',')}`;
const precioFinal = p => (p.oferta && p.oferta < p.precio ? p.oferta : p.precio);

function bloquePrecio(p) {
  const hayOferta = p.oferta && p.oferta < p.precio;
  return h('div', { clase: 'precio' }, h('b', {}, soles(precioFinal(p))), hayOferta ? h('s', {}, soles(p.precio)) : null);
}

function enlaceWhatsApp(p, talla, color) {
  const texto = `Hola Kairos Boutique, quiero pedir: ${p.nombre} (${p.id})`
    + (color ? ` · color ${color}` : '') + (talla ? ` · talla ${talla}` : '')
    + ` · ${soles(precioFinal(p))}`;
  return `https://wa.me/${DATOS.whatsapp}?text=${encodeURIComponent(texto)}`;
}

function tarjeta(p) {
  const fotos = p.fotos || [];
  const insignia = p.agotado ? 'Agotado' : p.etiqueta;
  return h('button', { clase: `prenda${p.agotado ? ' agotado' : ''}`, type: 'button', onclick: () => abrirFicha(p) },
    h('div', { clase: 'foto' },
      fotos[0] ? h('img', { src: fotos[0].src, alt: p.nombre, loading: 'lazy' }) : null,
      insignia ? h('span', { clase: `insignia${insignia === 'Oferta' ? ' oferta' : ''}` }, insignia) : null,
      fotos.length > 1 ? h('span', { clase: 'mas-fotos' }, `${fotos.length} fotos`) : null),
    h('div', { clase: 'info' },
      h('h2', {}, p.nombre),
      bloquePrecio(p),
      (p.colores || []).length ? h('span', { clase: 'colores' }, p.colores.join(' · ')) : null));
}

function grupoOpciones(titulo, valores) {
  if (!valores || !valores.length) return { nodo: null, valor: () => '' };
  let elegido = valores[0];
  const botones = valores.map(v => h('button', {
    clase: 'chip', type: 'button', 'aria-pressed': String(v === elegido),
    onclick: e => {
      elegido = v;
      botones.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      actualizar();
    },
  }, v));
  let actualizar = () => {};
  return {
    nodo: h('div', { clase: 'opciones' }, h('label', {}, titulo), h('div', { clase: 'opcion-fila' }, botones)),
    valor: () => elegido,
    alCambiar: f => { actualizar = f; },
  };
}

function abrirFicha(p) {
  const fotos = p.fotos || [];
  const galeria = h('div', { clase: 'galeria' }, fotos.map((f, i) => h('figure', {},
    h('img', { src: f.src, alt: `${p.nombre}, foto ${i + 1}` }),
    f.referencial ? h('span', { clase: 'referencial' }, 'Foto referencial') : null)));
  const puntos = fotos.length > 1 ? h('div', { clase: 'puntos' }, fotos.map((_, i) => h('button', {
    type: 'button', 'aria-label': `Ver foto ${i + 1}`, 'aria-current': String(i === 0),
    onclick: () => galeria.scrollTo({ left: galeria.clientWidth * i, behavior: 'smooth' }),
  }))) : null;
  if (puntos) galeria.addEventListener('scroll', () => {
    const i = Math.round(galeria.scrollLeft / galeria.clientWidth);
    [...puntos.children].forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  });

  const color = grupoOpciones('Color', p.colores);
  const talla = grupoOpciones('Talla', p.tallas);
  const pedir = h('a', { clase: 'pedir', target: '_blank', rel: 'noopener', 'aria-disabled': p.agotado ? 'true' : null },
    p.agotado ? 'Agotado' : 'Pedir por WhatsApp');
  const refrescar = () => { pedir.href = enlaceWhatsApp(p, talla.valor(), color.valor()); };
  color.alCambiar && color.alCambiar(refrescar);
  talla.alCambiar && talla.alCambiar(refrescar);
  refrescar();

  const ahorro = p.oferta && p.oferta < p.precio ? h('span', { clase: 'ahorro' }, `Ahorras ${soles(p.precio - p.oferta)}`) : null;
  const detalles = Object.entries(p.detalles || {});
  $('#ficha-cuerpo').replaceChildren(galeria, puntos || '',
    h('div', { clase: 'ficha-info' },
      h('h2', { id: 'ficha-nombre' }, p.nombre),
      bloquePrecio(p), ahorro,
      p.descripcion ? h('p', {}, p.descripcion) : null,
      color.nodo, talla.nodo,
      detalles.length ? h('dl', { clase: 'detalles' }, detalles.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])) : null,
      pedir));
  $('#ficha').showModal();
}

function pasaFiltro(p) {
  const texto = `${p.nombre} ${p.categoria} ${(p.colores || []).join(' ')} ${p.descripcion || ''}`.toLowerCase();
  if (FILTRO.busca && !texto.includes(FILTRO.busca)) return false;
  if (FILTRO.chip === 'Ofertas') return !!(p.oferta && p.oferta < p.precio);
  if (FILTRO.chip !== 'Todo') return p.categoria === FILTRO.chip;
  return true;
}

function pintar() {
  const lista = DATOS.productos.filter(pasaFiltro)
    .sort((a, b) => Number(!!a.agotado) - Number(!!b.agotado));
  $('#rejilla').replaceChildren(...lista.map(tarjeta));
  $('#vacio').hidden = lista.length > 0;
}

function pintarChips() {
  const cats = [...new Set(DATOS.productos.map(p => p.categoria))].sort();
  const opciones = ['Todo', 'Ofertas', ...(cats.length > 1 ? cats : [])];
  $('#chips').replaceChildren(...opciones.map(o => h('button', {
    clase: 'chip', type: 'button', 'aria-pressed': String(o === FILTRO.chip),
    onclick: () => { FILTRO.chip = o; pintarChips(); pintar(); },
  }, o)));
}

async function arrancar() {
  DATOS = await (await fetch('productos.json', { cache: 'no-cache' })).json();
  $('#lema').textContent = DATOS.lema || '';
  $('#cita').textContent = DATOS.cita || '';
  $('#presentacion').textContent = DATOS.presentacion || '';
  $('#pie-tienda').textContent = DATOS.tienda;
  $('#datos-tienda').textContent = [DATOS.ubicacion, DATOS.horario].filter(Boolean).join(' · ');
  $('#busca').addEventListener('input', e => { FILTRO.busca = e.target.value.trim().toLowerCase(); pintar(); });
  $('#pdf').addEventListener('click', () => window.print());
  $('#cerrar').addEventListener('click', () => $('#ficha').close());
  $('#ficha').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  pintarChips();
  pintar();
}
arrancar().catch(e => { $('#rejilla').textContent = `No se pudo cargar el catálogo: ${e.message}`; });
