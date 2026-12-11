// Utilidades de interfaz compartidas.
const CATEGORIAS = ["Presupuesto", "Proyecto", "Presentación", "Plano", "Documentación", "Fotos", "Otro"];

function el(tag, attrs, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const h of hijos.flat()) {
    if (h == null || h === false) continue;
    e.append(h instanceof Node ? h : document.createTextNode(String(h)));
  }
  return e;
}

function tamano(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  return (bytes / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
}

function fecha(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}

function extension(nombre) {
  const m = /\.([a-z0-9]{1,5})$/i.exec(nombre || "");
  return m ? m[1].toUpperCase() : "ARCH";
}

function tipoMime(nombre, mime) {
  if (mime) return mime;
  const e = extension(nombre).toLowerCase();
  return {
    pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
    gif: "image/gif", mp4: "video/mp4", mov: "video/quicktime", txt: "text/plain",
  }[e] || "application/octet-stream";
}

function sePuedeVer(mime) {
  return /^(application\/pdf|image\/|video\/mp4|text\/plain)/.test(mime || "");
}

function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = el("a", { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
