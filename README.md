# Sitio web — Fotógrafo Alex Par

Sitio estático (HTML + CSS + JavaScript, sin frameworks) con:

- ✅ Diseño editorial premium con animaciones
- ✅ Formularios de **reserva** y **contacto** que envían un correo real al fotógrafo (Web3Forms)
- ✅ Panel de administración en `/admin` para editar **precios, descripciones y fotos** sin tocar código (Decap CMS)
- ✅ Cabeceras y política de seguridad (CSP, HSTS, anti-clickjacking, honeypot anti-spam)

## Estructura

| Archivo/carpeta | Qué es |
|---|---|
| `*.html` | Las páginas del sitio |
| `styles.css` / `script.js` | Estilos y lógica |
| `data/precios.json` | Paquetes y precios (editable desde el panel) |
| `data/galeria.json` | Fotos del portafolio (editable desde el panel) |
| `admin/` | Panel de administración (Decap CMS) |
| `assets/uploads/` | Fotos subidas desde el panel |
| `_headers` | Cabeceras de seguridad (Netlify) |

## Ver el sitio en local

Los datos (`data/*.json`) se cargan con `fetch`, así que hay que usar un servidor local
(no abrir el archivo con doble clic):

```bash
python3 -m http.server 8000
# luego abre http://localhost:8000
```

Si se abre sin servidor, el sitio igualmente funciona con el contenido estático de respaldo.

## Paso 1 — Conectar los formularios (5 minutos)

1. Entra en **https://web3forms.com**
2. Escribe el **correo del fotógrafo** y pulsa *Create Access Key* (gratis)
3. Abre `script.js` y sustituye en la línea ~17:
   ```js
   const WEB3FORMS_ACCESS_KEY = "PEGA_AQUI_TU_ACCESS_KEY";
   ```
   por la clave recibida.

Desde ese momento, cada reserva/mensaje llega al correo con el asunto
`Nueva solicitud de reserva — Nombre (fecha hora)` y todos los datos del formulario.

> La Access Key es **pública por diseño**: solo permite enviar correos hacia ese buzón.
> No da acceso a leer nada. Los formularios además llevan campo honeypot anti-bots.

## Paso 2 — Publicar el sitio (Netlify, gratis)

1. Sube el proyecto a un repositorio de **GitHub** (ya está inicializado con git)
2. En **https://app.netlify.com** → *Add new site* → *Import from Git* → elige el repo
3. No hay comando de build: deja *Build command* vacío y *Publish directory* = raíz (`/`)
4. Netlify activa **HTTPS automático** y aplica las cabeceras de seguridad de `_headers`

Al tener dominio propio: reemplaza `fotografoalexpar.com` en `robots.txt` y `sitemap.xml`.

## Paso 3 — Activar el panel de administración

El panel usa **Decap CMS + Netlify Identity** (login gestionado por Netlify, sin contraseñas en el código):

1. En Netlify: *Site configuration → Identity → Enable Identity*
2. En *Identity → Registration*: selecciona **Invite only** (imprescindible, evita registros ajenos)
3. En *Identity → Services → Git Gateway*: pulsa **Enable Git Gateway**
4. En *Identity → Emails*: configura la ruta de las invitaciones a `/admin/`
5. Invita al fotógrafo desde *Identity → Invite users* con su correo
6. El fotógrafo abre `tusitio.com/admin`, crea su contraseña y ya puede:
   - Cambiar precios, nombres y descripciones de los paquetes
   - Subir, cambiar o eliminar fotos del portafolio
   - Al guardar, el sitio se actualiza solo en ~1 minuto

## Seguridad incluida

- **CSP** (Content-Security-Policy) definida en `_headers` para cada página: solo se permiten
  scripts propios, imágenes propias/Unsplash y conexiones a Web3Forms. Bloquea XSS e
  inyecciones externas. Se aplica automáticamente al publicar en Netlify/Cloudflare Pages.
- **HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy** en `_headers`.
- **Honeypot anti-spam** en ambos formularios.
- **Sin base de datos ni backend propio**: no hay nada que hackear del lado servidor.
- **Login del panel gestionado por Netlify Identity** (modo *solo por invitación*).
- El JS valida las URLs de las imágenes del CMS y construye el DOM sin `innerHTML`.
- `robots.txt` y cabecera `X-Robots-Tag` excluyen `/admin` de los buscadores.

## Pendientes recomendados

- Sustituir las fotos de Unsplash por las fotos reales (desde el propio panel `/admin`)
- Poner el teléfono/WhatsApp e Instagram reales (buscar `555` en los HTML)
- Si se añade Google Maps en contacto: cambiar `frame-src 'none'` por
  `frame-src https://www.google.com` en la CSP de `/contacto.html` dentro de `_headers`
