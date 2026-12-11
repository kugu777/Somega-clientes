# Área de clientes SOMEGA

Portal donde cada cliente entra con su clave y ve o descarga solo sus documentos
(presupuestos, proyectos, presentaciones, planos, fotos, enlaces).

- **Portal de clientes:** `https://kugu777.github.io/somega-clientes/`
- **Panel de administración:** `https://kugu777.github.io/somega-clientes/admin.html`

## Cómo se usa (Vicente)

1. Abre el panel. La primera vez en cada ordenador pega tu token de GitHub
   (en el panel tienes el enlace para crearlo: acceso solo a `somega-clientes`,
   permiso *Contents: Read and write*).
2. La primera vez del todo eliges la **contraseña del panel** (mínimo 10 caracteres).
3. *Nuevo cliente* → escribe el nombre → se genera su clave (tipo `K7MP-Q2XA-9RTE`).
4. En la ficha del cliente sube los archivos, elige el tipo y, si quieres, una nota.
5. Pulsa *Enviar por WhatsApp* o *Copiar mensaje* para mandarle el enlace y la clave.

Los cambios tardan 1 o 2 minutos en verse en el portal.

## Seguridad

- Cada archivo se cifra en tu navegador (AES-256-GCM) con una llave que sale de la clave
  del cliente (PBKDF2, 300.000 iteraciones). El servidor solo guarda datos cifrados.
- El nombre de la carpeta de cada cliente también sale de su clave: sin la clave no se
  puede saber de quién es una carpeta ni cuántos documentos tiene.
- La lista de clientes y sus claves (`datos/registro.bin`) va cifrada con la contraseña del panel.
- Los mensajes de los commits no llevan nombres de clientes.
- Si una clave se filtra, usa *Cambiar clave* en la ficha del cliente.

## Límites

- Máximo 50 MB por archivo (para vídeos, usa un enlace de YouTube o Drive).
- GitHub Pages admite hasta 1 GB en total.
