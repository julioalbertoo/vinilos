// Galería horizontal: cada disco asoma de su funda y el que queda en el centro sale y gira.

import { isHeavy, bothYears } from "./discogs.js";

// Discogs añade «(2)», «(3)»… a los artistas que se llaman igual: no se enseña.
const artistName = (name) => String(name || "").replace(/\s*\(\d+\)/g, "").replace(/\*/g, "").trim();

let selectedId = null; // Se recuerda para volver al mismo disco después de abrir su ficha.

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function coverImg(src, className) {
  const img = el("img", className);
  img.src = src;
  img.alt = "";
  img.loading = "lazy";
  img.decoding = "async";
  return img;
}

// Colores de galleta genérica; cada disco tiene siempre el mismo.
const LABEL_COLORS = ["#f6d6c4", "#e3dcff", "#cdeedd", "#ffe9a8", "#ffd3e1", "#cfe4ff"];

// Galleta real (foto de Discogs recortada) o, si aún no se tiene, una genérica con título y artista.
function fillLabel(label, item) {
  label.replaceChildren();
  label.classList.remove("is-real");
  const real = item.label && item.label.src && item.label.box;
  if (real) {
    const { ymin, xmin, ymax, xmax } = item.label.box;
    // La caja va en escala 0-1000. Se amplía la foto para que la caja llene el círculo.
    const w = (xmax - xmin) / 1000;
    const h = (ymax - ymin) / 1000;
    const img = coverImg(item.label.src, "gallery-label-photo");
    img.style.width = `${100 / w}%`;
    img.style.height = `${100 / h}%`;
    img.style.left = `${-(xmin / 1000 / w) * 100}%`;
    img.style.top = `${-(ymin / 1000 / h) * 100}%`;
    label.classList.add("is-real");
    label.append(img);
    return;
  }
  label.style.background = LABEL_COLORS[Number(item.release_id) % LABEL_COLORS.length] || LABEL_COLORS[0];
  label.append(el("span", "gallery-label-title", item.title || ""), el("span", "gallery-label-artist", artistName(item.artist)));
}

// ---------- Color del vinilo ----------

// Colores base de cada palabra que usa Discogs (inglés y español). El orden importa: primero las
// palabras más largas para que "turquoise" no se lea como otra cosa.
const VINYL_COLORS = [
  [/\b(turquoise|teal|aqua|cyan|turquesa)\b/i, "#1fa6a0"],
  [/\b(magenta|fuchsia|fucsia)\b/i, "#c2187a"],
  [/\b(purple|violet|lilac|lavender|morado|violeta|lila)\b/i, "#7a4bb5"],
  [/\b(pink|rosa)\b/i, "#f08cb4"],
  [/\b(red|crimson|rojo|burgundy|granate|oxblood)\b/i, "#c8202e"],
  [/\b(orange|naranja|tangerine)\b/i, "#f07c1f"],
  [/\b(gold|golden|dorado|mustard)\b/i, "#c9a227"],
  [/\b(yellow|amarillo|lemon)\b/i, "#f2c530"],
  [/\b(mint)\b/i, "#93dfbb"],
  [/\b(green|verde|olive|emerald|jade)\b/i, "#2e9e5b"],
  [/\b(blue|azul|navy|cobalt|sky)\b/i, "#2c64b5"],
  [/\b(brown|marr[oó]n|coffee|cola|bronze|copper)\b/i, "#7b4a2a"],
  [/\b(cream|beige|bone|ivory|crema|hueso)\b/i, "#efe3c2"],
  [/\b(silver|plateado)\b/i, "#b9bdc6"],
  [/\b(gr[ae]y|gris|smoke|smoky|ahumado)\b/i, "#8a8d93"],
  [/\b(white|blanco)\b/i, "#f3f1ea"],
  [/\b(black|negro)\b/i, "#1b1b1f"],
];

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// Colores que nombra el texto, en el orden en que aparecen (p. ej. "Red & Blue Marbled" → rojo, azul).
function colorsIn(text) {
  const found = [];
  for (const [re, hex] of VINYL_COLORS) {
    const m = text.match(re);
    if (m) found.push({ at: m.index, hex });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.hex).filter((hex, i, all) => all.indexOf(hex) === i);
}

// Fondo CSS del disco para un texto de color de Discogs; "" si es negro o no se reconoce.
export function vinylBackground(text) {
  if (!text) return "";
  const t = text.toLowerCase();
  if (/picture disc/.test(t)) return "";
  const clear = /\b(clear|transparent|transparente|crystal)\b/.test(t);
  const see = clear || /\b(translucent|transl[uú]cido|transparent)\b/.test(t);
  let colors = colorsIn(t);
  // Arcoíris o multicolor sin nombrar colores: vetas de todos los colores.
  const rainbow = /\b(rainbow|arco ?iris|multi-?colou?r(ed)?|tie-?dye)\b/.test(t);
  if (rainbow && colors.length < 2) colors = ["#c8202e", "#f07c1f", "#f2c530", "#2e9e5b", "#2c64b5", "#7a4bb5"];
  if (!colors.length && !clear) return "";
  if (!colors.length) colors = ["#c9d6dd"]; // transparente sin color: cristal grisáceo
  if (colors.length === 1 && colors[0] === "#1b1b1f") {
    if (!see) return ""; // negro normal
    colors = ["#4a4452"]; // negro translúcido: ahumado, se ve que deja pasar la luz
  }
  const alpha = clear && colors[0] === "#c9d6dd" ? 0.6 : see ? 0.72 : 1;
  const c = colors.map((hex) => hexToRgba(hex, alpha));

  // Surcos: líneas finas oscuras y claras por encima del color, para que se vea que es un disco.
  const grooves = "repeating-radial-gradient(circle, rgba(0,0,0,0.16) 0 1px, rgba(255,255,255,0.06) 1px 2.5px)";
  const ring = "radial-gradient(circle, transparent 0 34%, rgba(0,0,0,0.35) 34.5% 36%, transparent 36.5%)";
  const shine = "conic-gradient(from 40deg, rgba(255,255,255,0) 0deg, rgba(255,255,255,0.18) 30deg, rgba(255,255,255,0) 70deg, rgba(255,255,255,0) 200deg, rgba(255,255,255,0.12) 230deg, rgba(255,255,255,0) 260deg)";

  let base;
  if (/\b(splatter|salpicad)/.test(t)) {
    // Fondo del primer color con manchas del segundo (o blancas si solo hay uno).
    const dot = c[1] || "rgba(255,255,255,0.85)";
    const spots = [
      [22, 30, 3.5], [68, 20, 2.5], [80, 62, 4], [28, 76, 3], [14, 52, 2], [58, 88, 2.5], [88, 38, 2],
      [40, 12, 2], [72, 80, 2], [10, 36, 1.5], [36, 92, 1.5], [90, 72, 1.5], [62, 8, 1.5], [18, 68, 1.5],
    ]
      .map(([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%, ${dot} 0 ${r}%, transparent ${r + 0.5}%)`)
      .join(", ");
    base = `${spots}, ${c[0]}`;
  } else if (c.length > 1 || /\b(marbled?|swirl|galaxy|jaspeado|mezcla)\b/.test(t)) {
    // Jaspeado: los colores se reparten en vetas alrededor del disco, que se ven al girar.
    const list = c.length > 1 ? c : [c[0], hexToRgba("#ffffff", alpha * 0.8)];
    const stops = [];
    for (let i = 0; i < 6; i++) stops.push(list[i % list.length]);
    stops.push(stops[0]);
    base = `conic-gradient(from 10deg, ${stops.join(", ")})`;
  } else {
    base = c[0];
  }
  return `${ring}, ${shine}, ${grooves}, ${base}`;
}

// Color de cada vinilo de un doble/triple LP. Si el texto nombra un color por disco separado por comas
// ("Red W/ Black Splatter, Yellow W/ Black Splatter, Green…"), cada uno lleva el suyo; si no, todos el mismo.
const hasColor = (p) => colorsIn(p.toLowerCase()).length > 0 || /\b(clear|transparent|transparente|crystal)\b/i.test(p);

export function discColors(text, count) {
  const parts = String(text || "")
    .split(/[,;]/)
    .map((p) => p.trim())
    .filter(hasColor);
  if (parts.length >= 2) return Array.from({ length: count }, (_, i) => parts[i % parts.length]);
  // Colores separados por «/», tantos como vinilos: uno por vinilo. Lo que va detrás («w/Black Splatter»)
  // vale para todos. ("Yellow/Pink/Green/Orange Mix w/Black Splatter" en una caja de 4 LP).
  if (count > 1) {
    const m = String(text || "").match(/^(.*?)(\s+(?:w\/|with\b).*)?$/i);
    const tail = (m[2] || "").trim();
    const slashed = m[1].replace(/\b(mix|mixed|set)\b/gi, "").split("/").map((p) => p.trim()).filter(Boolean);
    // "Red/Blue Marbled" o "Black/White Split" son un solo vinilo con dos colores: no se reparten.
    const blended = /\b(marbled?|swirl|galaxy|split|haze|mezcla|jaspeado|tie-?dye|blend)\b/i.test(slashed.at(-1) || "");
    if (!blended && slashed.length === count && slashed.every(hasColor)) return slashed.map((p) => (tail ? `${p} ${tail}` : p));
  }
  return Array(count).fill(text || "");
}

// Color de cada vinilo de un disco, uno por vinilo (un doble LP da dos). "" = negro. Para «Datos».
export function vinylColorsOf(item) {
  return discColors(item.color, discCount(item));
}

// Colores (hex) con que se pinta un texto de color de Discogs, para ordenarlos y dibujar la paleta.
// Transparente sin color: cristal; arcoíris: todos. [] si no se reconoce ninguno.
export function vinylHexes(text) {
  const t = String(text || "").toLowerCase();
  const colors = colorsIn(t);
  if (/\b(rainbow|arco ?iris|multi-?colou?r(ed)?|tie-?dye)\b/.test(t) && colors.length < 2) {
    return ["#c8202e", "#f07c1f", "#f2c530", "#2e9e5b", "#2c64b5", "#7a4bb5"];
  }
  if (!colors.length && /\b(clear|transparent|transparente|crystal)\b/.test(t)) return ["#c9d6dd"];
  return colors;
}

// Número de vinilos que trae el disco (1 si no se sabe). Se pintan como mucho 4 para no tapar la funda.
function discCount(item) {
  return Math.max(1, Number(item.discs) || 1);
}

function fillDisc(disc, item) {
  const count = discCount(item);
  const colors = discColors(item.color, count);
  const background = vinylBackground(colors[0]);
  disc.style.background = background;
  disc.classList.toggle("is-colored", Boolean(background));
  const wrap = disc.parentElement;

  // Doble, triple LP…: los otros vinilos asoman detrás del primero, cada uno con su color.
  wrap.querySelectorAll(".gallery-disc-extra").forEach((n) => n.remove());
  const shown = Math.min(count, 4);
  for (let i = shown - 1; i >= 1; i--) {
    const extra = el("span", "gallery-disc gallery-disc-extra");
    // En abanico: uno a la derecha, otro a la izquierda y el cuarto un poco más arriba.
    const [x, y] = [null, [16, -4], [-16, -4], [0, -12]][i];
    extra.style.translate = `${x}% ${y}%`;
    const bg = vinylBackground(colors[i]);
    extra.style.background = bg;
    extra.classList.toggle("is-colored", Boolean(bg));
    wrap.prepend(extra);
  }
  wrap.classList.toggle("is-multi", count > 1);
  let many = wrap.querySelector(".gallery-discs");
  if (count > 1 && !many) {
    many = el("span", "gallery-discs");
    wrap.append(many);
  }
  if (many) many.textContent = count > 1 ? `${count} LP` : "";

  // Vinilo pesado (180 g o más): canto más grueso y una etiqueta con el gramaje.
  const heavy = isHeavy(item.weight || "");
  wrap.classList.toggle("is-heavy", heavy);
  let badge = wrap.querySelector(".gallery-weight");
  if (heavy && !badge) {
    badge = el("span", "gallery-weight");
    wrap.append(badge);
  }
  if (badge) badge.textContent = heavy ? item.weight : "";
}

function fillSleeve(sleeve, item) {
  // Portada grande si se tiene; la miniatura de 150 px se ve pixelada a este tamaño.
  const src = item.cover || item.thumb;
  sleeve.replaceChildren(src ? coverImg(src, "") : el("span", "gallery-sleeve-empty", "💿"));
}

// Repinta la galleta y la funda de un disco ya pintado (cuando llegan en segundo plano).
export function updateSlide(item) {
  const slide = document.querySelector(`.gallery-slide[data-id="${item.release_id}"]`);
  if (!slide) return;
  fillLabel(slide.querySelector(".gallery-label"), item);
  fillDisc(slide.querySelector(".gallery-disc:not(.gallery-disc-extra)"), item);
  fillSleeve(slide.querySelector(".gallery-sleeve"), item);
}

function renderSlide(item) {
  const slide = el("button", "gallery-slide");
  slide.type = "button";
  slide.dataset.id = item.release_id;
  slide.setAttribute("aria-label", [item.title, artistName(item.artist)].filter(Boolean).join(", "));

  // Dos capas: la de fuera desliza el disco fuera de la funda y la de dentro gira.
  const discWrap = el("span", "gallery-disc-wrap");
  const disc = el("span", "gallery-disc");
  const label = el("span", "gallery-label");
  fillLabel(label, item);
  disc.append(label);
  discWrap.append(disc, el("span", "gallery-shine"));
  fillDisc(disc, item);

  const sleeve = el("span", "gallery-sleeve");
  fillSleeve(sleeve, item);

  slide.append(discWrap, sleeve);
  return slide;
}

// Formas de salir el disco de la funda (ver styles.css). Nunca la misma dos veces seguidas.
const DISC_ANIMS = ["rebote", "giro", "salto", "asoma", "elastico", "lento", "tambaleo", "moneda", "latido", "cohete", "zigzag", "temblor"];
let lastDiscAnim = "";

function randomDiscAnim() {
  const options = DISC_ANIMS.filter((name) => name !== lastDiscAnim);
  lastDiscAnim = options[Math.floor(Math.random() * options.length)];
  return lastDiscAnim;
}

// items: entradas del historial. onOpen(item): se llama al pulsar el disco que ya está en el centro.
export function renderGallery(items, onOpen) {
  const track = document.getElementById("gallery-track");
  const title = document.getElementById("gallery-title");
  const meta = document.getElementById("gallery-meta");
  const count = document.getElementById("gallery-count");
  const speed = document.getElementById("gallery-speed");
  const slides = items.map(renderSlide);
  track.replaceChildren(...slides);
  document.getElementById("gallery-random").hidden = items.length < 2;
  if (!items.length) return;

  let current = -1;
  function select(index) {
    if (index === current) return;
    current = index;
    slides.forEach((slide, i) => {
      const selected = i === index;
      // Se pone la animación antes de seleccionar, para que arranque con la de este disco.
      const wrap = slide.querySelector(".gallery-disc-wrap");
      if (selected) wrap.dataset.anim = randomDiscAnim();
      else delete wrap.dataset.anim;
      slide.classList.toggle("is-selected", selected);
      slide.setAttribute("aria-current", selected ? "true" : "false");
    });
    const item = items[index];
    selectedId = item.release_id;
    title.textContent = item.title;
    meta.textContent = [artistName(item.artist), bothYears(item), discCount(item) > 1 && `${discCount(item)} LP`, isHeavy(item.weight || "") && item.weight].filter(Boolean).join(" · ");
    speed.textContent = item.speed || "";
    count.textContent = `${index + 1} de ${items.length}`;
  }

  // El seleccionado es el que tiene su centro más cerca del centro del carrusel.
  function nearestToCenter() {
    const box = track.getBoundingClientRect();
    const center = box.left + box.width / 2;
    let best = 0;
    let bestDistance = Infinity;
    slides.forEach((slide, i) => {
      const r = slide.getBoundingClientRect();
      const distance = Math.abs(r.left + r.width / 2 - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    return best;
  }

  let frame = 0;
  track.onscroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      select(nearestToCenter());
    });
  };

  slides.forEach((slide, i) => {
    slide.addEventListener("click", () => {
      if (i === current) onOpen(items[i]);
      else slide.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
  });

  // Dado: lleva al centro un disco al azar (nunca el que ya está).
  const random = document.getElementById("gallery-random");
  random.hidden = items.length < 2;
  random.onclick = () => {
    let next = Math.floor(Math.random() * (items.length - 1));
    if (next >= current) next += 1;
    slides[next].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  track.onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = slides[Math.min(slides.length - 1, Math.max(0, current + step))];
    next.focus({ preventScroll: true });
    next.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  // Vuelve al disco que estaba elegido (si sigue existiendo); si no, al primero.
  const start = Math.max(0, items.findIndex((item) => item.release_id === selectedId));
  requestAnimationFrame(() => {
    const slide = slides[start];
    track.scrollLeft = slide.offsetLeft + slide.offsetWidth / 2 - track.clientWidth / 2;
    select(start);
  });
}
