# ATS CV Studio

Aplicación web para crear una hoja de vida en formato compatible con sistemas **ATS** (Applicant Tracking System). Formulario guiado, vista previa A4 en vivo, puntaje ATS con recomendaciones, comparador de palabras clave contra la oferta y exportación a PDF, DOCX, TXT, HTML y JSON.

Funciona **sin backend ni registro**: los borradores se guardan en el `localStorage` del navegador y **el contenido del CV nunca se envía a un servidor**.

## Estado

- Proyecto local en `/home/plurall/source/cv-ats`.
- Publicado como sitio estático en Firebase Hosting.
- Sin cuentas. Analítica agregada opcional con Google Analytics 4, activa solo tras consentimiento explícito (ver «Analítica»).

## Funcionalidad

- **Editor por secciones** con formulario guiado y ayudas de redacción.
- **Vista previa A4 en vivo** (una columna, tipografía Arial, blanco y negro).
- Secciones: datos personales, perfil, experiencia, habilidades, educación, proyectos, certificaciones y cursos, logros y publicaciones, voluntariado, idiomas y referencias.
- Orden de secciones **fijo ATS** (no se puede alterar); cada sección se puede mostrar/ocultar.
- **Arrastrar y soltar** para reordenar tarjetas (empleos, proyectos, skills, etc.) y logros dentro de su sección, con botones de flechas como alternativa accesible.
- Ajustes de **tamaño de letra** (10–12 pt) e **idioma del CV** (español/inglés); la interfaz permanece en español.
- **Puntaje ATS 0–100** con checklist detallado y consejos accionables (35 % formato, 35 % contenido, 20 % calidad, 10 % optimización).
- **Comparador de vacante**: pega la descripción del puesto y resalta palabras clave presentes y faltantes en el CV. 100 % local, sin IA ni llamadas externas.
- **Texto para ATS**: pestaña con el CV en texto plano, en orden de lectura y copiable, más avisos de secciones vacías, viñetas de más de dos líneas y fechas incompletas.
- **Portada y guías indexables**: prerender estático (`@angular/ssr`) de la portada y de dos guías (formato ATS y palabras clave), con `robots.txt`, `sitemap.xml`, canonical, Open Graph e imagen social.
- **Deshacer/Rehacer** con botones y atajos `Ctrl+Z` / `Ctrl+Shift+Z` (20 pasos, solo durante la sesión).
- **Varios borradores** con autoguardado, renombrar, duplicar y eliminar.
- **Exportación**:
  - PDF A4 limpio generado localmente: texto seleccionable, sin encabezado/pie, sin número de página, sin nada añadido por el navegador.
  - DOCX (Word) generado localmente, para portales que exigen archivo de Word.
  - Texto plano (TXT) para la prueba de “copiar y pegar en un editor de texto”.
  - HTML autocontenido (CSS incluido) para abrir o publicar.
  - JSON para respaldo o para importar en otro equipo.
- Ejemplo ficticio precargable (“Cargar ejemplo”) y arranque en blanco.

## Stack

- [Angular 20](https://angular.dev/) standalone + signals y detección de cambios zoneless.
- TypeScript estricto.
- CSS propio, sin frameworks ni dependencias de UI.
- Sin librerías de PDF: el PDF se escribe a mano en JS nativo (`core/pdf.ts`, PDF-1.4, fuentes base-14 Helvetica + WinAnsi), sin backend.

## Ejecutar en local

Requisitos: Node.js 20+ y npm.

```bash
cd /home/plurall/source/cv-ats
npm install
npm start
```

Abre <http://localhost:4200>.

Para servir el build de producción:

```bash
npm run build
npx http-server dist/cv-ats/browser -p 8080
```

## Pruebas

```bash
npm test
# o, en un solo paso y sin modo watch:
npm run test:ci
```

Cubren el motor ATS (pesos, puntaje, secciones ocultas), el guardado/borradores/importación y el renderizado del documento (escapado, orden de secciones, idioma y tamaño de letra).

## Compilar y publicar

```bash
npm run build
```

El resultado queda en `dist/cv-ats/browser`.

### Google Cloud / Firebase Hosting (producción)

Producción: <https://mihojadevidahoy.web.app> (proyecto `stalwart-coast-439901-d0`).

```bash
./deploy.sh            # build + deploy
./deploy.sh no-build   # solo publicar el build existente
```

> 📖 **Guía completa de despliegue:** Ver [DEPLOY.md](DEPLOY.md)

### GitHub Pages

1. Crea el repositorio y sube el proyecto.
2. Compila con el `base-href` correcto (por ejemplo, si el repo se llama `cv-ats`):

   ```bash
   npx ng build --base-href /cv-ats/
   ```

3. Publica el contenido de `dist/cv-ats/browser` en la rama `gh-pages` (o usa la acción de GitHub Pages).

### Netlify / Vercel

- Build command: `npm run build`
- Publish directory: `dist/cv-ats/browser`
- No requiere variables de entorno ni backend.

> Si cambias el nombre del repositorio, ajusta el `base-href`. Para un dominio raíz, `--base-href /` es suficiente.

## Estructura

```
src/
  app/
    ats/                 Panel visual del análisis ATS
    core/
      ats.service.ts     Motor de reglas y puntaje (100 % local)
      cv-document.ts     Renderizador HTML + CSS del CV (fuente única)
      cv-outline.ts      Bloques del CV para exportar TXT
      cv-factory.ts      CV vacío y CV de ejemplo
      cv-labels.ts       Etiquetas ES/EN, meses y utilidades
      cv-store.service.ts Borradores, autoguardado y localStorage
      docx.ts            Generador DOCX nativo (ZIP + XML, sin dependencias)
      pdf.ts             Generador de PDF nativo (PDF-1.4, Helvetica, sin dependencias)
      export.service.ts  PDF limpio, DOCX, TXT, HTML y JSON
    editor/              Formulario guiado, pestañas y diálogo de borradores
    landing/             Página de inicio
    preview/             Vista previa A4
    models/              Modelo de datos y tipos del reporte ATS
  styles.css             Reset y estilos globales
```

El mismo renderizador (`renderCvBody` + `buildCvCss`) alimenta la vista previa y la exportación, de modo que lo que se ve es exactamente lo que se descarga.

## Motor ATS

| Categoría | Peso | Qué revisa |
| --- | ---: | --- |
| Formato | 35 | Una columna, sin foto/íconos, tamaño de letra (10–12 pt), fechas consistentes, PDF de texto y márgenes A4. |
| Contenido | 35 | Contacto completo, titular, perfil de 3–5 líneas, experiencia con fechas y en orden cronológico inverso, verbos de acción, logros cuantificados, educación y habilidades por categorías. |
| Calidad | 20 | Extensión de 1–2 páginas, bullets de 1–2 líneas, sin frases débiles, sin datos sensibles, texto limpio. |
| Optimización | 10 | Títulos de sección estándar, palabras clave del cargo, amplitud de habilidades y siglas explicadas entre paréntesis. |

Umbrales: **verde ≥ 85**, **ámbar 60–84**, **rojo < 60**. El puntaje es orientativo: no existe un estándar único de ATS y cada empresa configura el suyo. No bloquea la descarga; solo advierte.

Las secciones ocultas no suman puntaje (el análisis solo considera lo que realmente se imprime).

## Privacidad y datos

- Claves de almacenamiento:
  - `cv-ats:v1:drafts` — índice de borradores.
  - `cv-ats:v1:active` — id del borrador abierto.
  - `cv-ats:v1:cv:<id>` — contenido de cada CV.
- Todo se guarda en el navegador. Si se limpian los datos del navegador, los borradores se pierden.
- El JSON exportado permite respaldar o mover un CV a otro equipo mediante “Mis CVs → Importar JSON”.
- No se envían datos personales ni contenido del CV a terceros.

## Analítica (opcional)

- Telemetría agregada y anónima con **Google Analytics 4** para medir tráfico y uso del editor (creación de CV, pestaña ATS, comparación de oferta y descargas por formato).
- **Opt-in**: no se carga ningún script de GA4 hasta que el usuario pulsa «Aceptar» en el banner; la decisión se guarda en `cv-ats:v1:analytics-consent` y se puede cambiar borrando esa clave.
- Nunca se envían nombres, correos, texto del CV, nombres de archivo ni descripciones de oferta: el tipado de `AnalyticsEvent` solo permite categorías y rangos.
- Desactivada por completo en `localhost` y en builds de desarrollo; retención configurada en GA4 de 2 meses.
- El ID de propiedad se configura en `src/app/core/analytics.config.ts`. Con el valor vacío, la app no realiza ninguna llamada externa. Ver guía de creación en `DEPLOY.md`.

## Decisiones de diseño ATS

Guías consultadas (MIT, Virginia Tech, University at Buffalo, Roche, Indeed, guías 2026): el diseño sigue el "layout conservador" que recomiendan todas.

- Una sola columna, sin tablas, columnas paralelas ni cajas flotantes.
- Sin foto, íconos, barras de nivel ni gráficos.
- Fuente estándar (Arial/Helvetica) de 10 a 12 pt y texto seleccionable en el PDF.
- Datos de contacto en el cuerpo del documento, nunca en encabezados o pies de página.
- Encabezados de sección reconocibles y fechas “Mes Año - Mes Año” con el mismo formato y espacios alrededor del guion.
- Datos de contacto separados con `|` (una o dos líneas); **Educación en dos líneas** por estudio (`Título:` + `Institución y fechas: institución | Mes Año - Mes Año`).
- Experiencia en orden cronológico inverso (lo más reciente primero).
- Siglas explicadas entre paréntesis la primera vez que aparecen.
- Énfasis en verbos de acción y resultados cuantificados.
- Sin datos sensibles (edad, estado civil, documento, nacionalidad, religión).

## Limitaciones conocidas

- El PDF es un generador mínimo (no pixel-perfect frente a Chrome): una columna limpia, A4, orden correcto, texto seleccionable, Helvetica base-14 + WinAnsi; la paginación puede variar sutilmente. HTML/TXT/DOCX están como respaldo si un ATS concreto falla.
- El DOCX generado es un WordprocessingML mínimo y válido (probado con `unzip` y validación XML): texto con formato básico, sin estilos complejos ni historial de cambios.
- No hay sincronización en la nube ni cuentas: el respaldo es el JSON.
- El comparador usa coincidencia léxica sencilla (palabras sueltas, plurales y variantes de género); no interpreta sinónimos ni contexto.
- El puntaje es una guía, no una garantía de pasar un ATS específico: cada empresa configura el suyo.
