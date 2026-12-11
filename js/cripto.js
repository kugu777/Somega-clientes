// Cifrado compartido por el portal y el panel de administración.
// Cada cliente tiene una clave (p. ej. K7MP-Q2XA-9RTE). De esa clave salen, con PBKDF2,
// dos cosas: el nombre de su carpeta (id) y la llave AES que cifra sus archivos.
// Sin la clave no se puede saber a quién pertenece una carpeta ni abrir nada de ella.
const Cripto = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 símbolos, sin O/0 ni I/1
  const ITER_CLIENTE = 300000;
  const ITER_ADMIN = 600000;

  function normalizar(clave) {
    // Mayúsculas y sin guiones ni espacios: "k7mp q2xa 9rte" vale igual que "K7MP-Q2XA-9RTE".
    return String(clave || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function nuevaClave() {
    const b = crypto.getRandomValues(new Uint8Array(12));
    let s = "";
    for (const x of b) s += ALFABETO[x & 31];
    return s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8, 12);
  }

  function hex(buf) {
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function pbkdf2(secreto, sal, iter, bits) {
    const base = await crypto.subtle.importKey("raw", enc.encode(secreto), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(sal), iterations: iter, hash: "SHA-256" }, base, bits);
  }

  async function llaveAES(bytes) {
    return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  }

  // Devuelve { id, llave } para la clave de un cliente.
  async function accesoCliente(clave) {
    const n = normalizar(clave);
    const bits = new Uint8Array(await pbkdf2(n, "somega-portal-v1", ITER_CLIENTE, 512));
    return { id: hex(bits.slice(32, 48)), llave: await llaveAES(bits.slice(0, 32)) };
  }

  async function llaveAdmin(contrasena) {
    const bits = await pbkdf2(String(contrasena), "somega-admin-v1", ITER_ADMIN, 256);
    return llaveAES(bits);
  }

  async function cifrar(llave, datos) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, llave, datos));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv, 0);
    out.set(ct, 12);
    return out;
  }

  async function descifrar(llave, datos) {
    const b = new Uint8Array(datos);
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, llave, b.slice(12)));
  }

  const cifrarJSON = (llave, obj) => cifrar(llave, enc.encode(JSON.stringify(obj)));
  const descifrarJSON = async (llave, datos) => JSON.parse(dec.decode(await descifrar(llave, datos)));

  function nombreAleatorio() {
    return hex(crypto.getRandomValues(new Uint8Array(10)));
  }

  return { normalizar, nuevaClave, accesoCliente, llaveAdmin, cifrar, descifrar, cifrarJSON, descifrarJSON, nombreAleatorio };
})();
if (typeof module !== "undefined") module.exports = Cripto;
