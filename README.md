# Segundo desayuno en la Comarca

Una web de una sola página para que los invitados confirmen si vienen a la fiesta de la Tierra Media.

```
site/                 la web (es lo que se publica)
  index.html          estructura, ilustraciones SVG y etiquetas de vista previa
  styles.css          estilos
  app.js              lógica (cuenta atrás, formulario, Compañía, panel)
  config.js           ← LOS DATOS DE LA FIESTA: lo único que hay que tocar
  og-image.jpg        imagen de la vista previa en WhatsApp
  img/mapa.svg        mapa sepia de fondo
supabase/schema.sql   base de datos (tablas, funciones y clave del anfitrión)
herramientas/         script para regenerar og-image.jpg
netlify.toml          configuración de publicación en Netlify
```

## 1. Rellena los datos de la fiesta

Abre `site/config.js` y cambia la fecha, la hora, el lugar, la dirección, el teléfono y tu nombre (la firma de la carta). Las líneas marcadas con `TODO` son las que faltan.

Si cambias el nombre de la fiesta, cámbialo también en las etiquetas `<title>` y `og:` del principio de `site/index.html` (son las que lee WhatsApp).

## 2. Crea la base de datos en Supabase (unos 10 minutos)

1. Entra en [supabase.com](https://supabase.com), crea una cuenta gratuita y un proyecto nuevo (región: Europa).
2. Abre `supabase/schema.sql` y **cambia `CAMBIA-ESTA-CLAVE`** (al final del archivo) por la clave que quieras para tu panel.
3. En Supabase, ve a **SQL Editor → New query**, pega todo el archivo y pulsa **Run**.
4. Ve a **Project Settings → API** (o **Data API** / **API Keys**) y copia:
   - la **Project URL** (`https://xxxx.supabase.co`)
   - la clave **anon** o **publishable** (es pública por diseño; nunca copies la `service_role` ni la `secret`)
5. Pégalas en `site/config.js`, en `supabase.url` y `supabase.anonKey`.

Mientras esos dos valores estén vacíos, la web funciona en **modo de prueba**: guarda las respuestas solo en tu navegador y la clave del panel es `demo`. Sirve para probarla, no para compartirla.

**Seguridad:** los invitados no pueden leer ni escribir la tabla directamente, solo llamar a las funciones. La lista pública muestra únicamente nombre, número de personas y personaje. Para editar o cancelar una respuesta hace falta el código secreto que recibe quien la envió. Tu panel comprueba la clave dentro de la base de datos, cifrada con bcrypt.

Para cambiar la clave más adelante, ejecuta solo el último bloque de `schema.sql` (el `insert … on conflict`) con la nueva clave.

## 3. Publica en Netlify

1. Sube los cambios a GitHub.
2. En [netlify.com](https://netlify.com): **Add new site → Import an existing project → GitHub**, y elige este repositorio y la rama que quieras publicar.
3. Netlify lee `netlify.toml`: publica la carpeta `site` y rellena sola la dirección de la web en las etiquetas de vista previa. No hay que configurar nada más.
4. Si quieres, en **Site configuration → Change site name** ponle un nombre bonito, por ejemplo `segundo-desayuno.netlify.app`.

Después de cambiar el nombre del sitio, vuelve a desplegarlo (**Deploys → Trigger deploy**) para que la vista previa de WhatsApp use la dirección nueva. WhatsApp guarda la vista previa en caché: si la compartiste antes, puede tardar en actualizarse.

## Uso

- **Invitados:** abren el enlace, se apuntan y pueden cambiar o cancelar su respuesta desde el mismo móvil. Al apuntarse reciben un enlace personal para hacerlo desde otro dispositivo.
- **Tu panel:** pulsa «Rincón del anfitrión» en el pie de página (o añade `#anfitrion` al final del enlace). Verás el total de personas, las que están en duda, las alergias y todas las respuestas, y podrás descargarlas en CSV (se abre directamente con Excel).

## Regenerar la imagen de vista previa

Si cambias el nombre de la fiesta, regenera `site/og-image.jpg` (necesitas Node y Playwright):

```bash
python3 -m http.server 8765 --directory site &
node herramientas/generar-og.js
```
