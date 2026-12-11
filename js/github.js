// Acceso mínimo a la API de GitHub para guardar los archivos cifrados en el repositorio.
// Cada guardado es un único commit con todos los cambios (altas y bajas de archivos).
class Repo {
  constructor({ propietario, repo, rama = "main", token }) {
    Object.assign(this, { propietario, repo, rama, token });
    this.base = `https://api.github.com/repos/${propietario}/${repo}`;
  }

  async api(ruta, opciones = {}, aceptar = "application/vnd.github+json") {
    const r = await fetch(ruta.startsWith("http") ? ruta : this.base + ruta, {
      ...opciones,
      cache: "no-store",
      headers: {
        Accept: aceptar,
        Authorization: "Bearer " + this.token,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(opciones.body ? { "Content-Type": "application/json" } : {}),
      },
    });
    if (!r.ok) {
      let txt = "";
      try { txt = (await r.json()).message || ""; } catch (_) {}
      const e = new Error(`GitHub respondió ${r.status}${txt ? ": " + txt : ""}`);
      e.status = r.status;
      throw e;
    }
    return r;
  }

  async comprobar() {
    const info = await (await this.api("")).json();
    if (!info.permissions || !info.permissions.push) throw new Error("El token no tiene permiso de escritura en el repositorio.");
    return info;
  }

  // Devuelve los bytes de un archivo, o null si no existe.
  async leer(ruta) {
    try {
      const r = await this.api(`/contents/${ruta}?ref=${this.rama}`, {}, "application/vnd.github.raw+json");
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }

  // Lista las rutas de todos los archivos que hay bajo una carpeta.
  async listar(carpeta) {
    const ref = await (await this.api(`/git/ref/heads/${this.rama}`)).json();
    const arbol = await (await this.api(`/git/trees/${ref.object.sha}?recursive=1`)).json();
    return arbol.tree.filter(t => t.type === "blob" && t.path.startsWith(carpeta + "/")).map(t => t.path);
  }

  // cambios: [{ ruta, datos: Uint8Array }] para crear/sustituir, [{ ruta, borrar: true }] para borrar.
  async guardar(cambios, mensaje, alProgreso = () => {}) {
    const ref = await (await this.api(`/git/ref/heads/${this.rama}`)).json();
    const padre = ref.object.sha;
    const commitPadre = await (await this.api(`/git/commits/${padre}`)).json();
    const entradas = [];
    let n = 0;
    for (const c of cambios) {
      if (c.borrar) {
        entradas.push({ path: c.ruta, mode: "100644", type: "blob", sha: null });
        continue;
      }
      alProgreso(`Subiendo ${++n} de ${cambios.filter(x => !x.borrar).length}…`);
      const blob = await (await this.api("/git/blobs", {
        method: "POST",
        body: JSON.stringify({ content: aBase64(c.datos), encoding: "base64" }),
      })).json();
      entradas.push({ path: c.ruta, mode: "100644", type: "blob", sha: blob.sha });
    }
    alProgreso("Guardando…");
    const arbol = await (await this.api("/git/trees", {
      method: "POST",
      body: JSON.stringify({ base_tree: commitPadre.tree.sha, tree: entradas }),
    })).json();
    const commit = await (await this.api("/git/commits", {
      method: "POST",
      body: JSON.stringify({ message: mensaje, tree: arbol.sha, parents: [padre] }),
    })).json();
    await this.api(`/git/refs/heads/${this.rama}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: commit.sha }),
    });
    return commit.sha;
  }
}

function aBase64(bytes) {
  let s = "";
  const trozo = 0x8000;
  for (let i = 0; i < bytes.length; i += trozo) s += String.fromCharCode.apply(null, bytes.subarray(i, i + trozo));
  return btoa(s);
}
if (typeof module !== "undefined") module.exports = { Repo };
