# Segundo desayuno en la Comarca

Una web de una sola página para que los invitados confirmen si vienen a la fiesta de la Tierra Media.

```
site/                       la web (es lo que se publica)
  config.js                 ← LOS DATOS DE LA FIESTA: lo único que hay que tocar
  index.html, styles.css, app.js, og-image.jpg, img/
netlify/functions/api.mjs   guarda las respuestas en Netlify (Netlify Blobs)
herramientas/               script para regenerar og-image.jpg
netlify.toml, package.json  configuración de publicación
```

## 1. Datos de la fiesta

Están en `site/config.js`. Las líneas con `TODO` son las que faltan.

## 2. Publicar en Netlify (lo único que hay que hacer)

1. Entra en [app.netlify.com](https://app.netlify.com) y pulsa **Sign up → GitHub**.
2. Pulsa **Add new project → Import an existing project → GitHub** y elige el repositorio **HobbitonAldeano**.
3. En **Branch to deploy**, elige `claude/quirky-lamport-kukah0`. No toques nada más y pulsa **Deploy**.
4. En uno o dos minutos te dará un enlace `https://….netlify.app`. Ese es el enlace para tus amigos.

Las respuestas se guardan solas en Netlify: no hace falta ninguna base de datos ni configurar nada más.
Si abres la web en tu ordenador (sin Netlify), funciona en **modo de prueba**: las respuestas se quedan en tu navegador y la clave del panel es `demo`.

**Clave del panel del anfitrión:** te la ha dado Claude en la conversación. Para cambiarla: en Netlify, **Project configuration → Environment variables → Add a variable**, con nombre `HOST_PASSWORD` y la clave nueva como valor; después, **Deploys → Trigger deploy**.

Si cambias el nombre del sitio en Netlify, vuelve a desplegar para que la vista previa de WhatsApp use la dirección nueva.

## Uso

- **Invitados:** abren el enlace, se apuntan y pueden cambiar o cancelar su respuesta desde el mismo móvil. Al apuntarse reciben un enlace personal para hacerlo desde otro dispositivo.
- **Tu panel:** pulsa «Rincón del anfitrión» en el pie de página (o añade `#anfitrion` al final del enlace). Verás el total de personas, las que están en duda, las alergias y todas las respuestas, y podrás descargarlas en CSV (se abre directamente con Excel).

## Regenerar la imagen de vista previa

Si cambias el nombre de la fiesta, regenera `site/og-image.jpg` (necesitas Node y Playwright):

```bash
python3 -m http.server 8765 --directory site &
node herramientas/generar-og.cjs
```
