# Guía de despliegue — cv-ats (Google Cloud)

Documentación del despliegue en producción, siguiendo el mismo esquema que
`turnobot`: build local y publicación en **Firebase Hosting** (parte de Google
Cloud) dentro del proyecto `stalwart-coast-439901-d0`, usando un script REST y
sin necesidad de la CLI de Firebase.

cv-ats es una app **100 % estática** (Angular 20): no hay backend, base de
datos ni secretos. Por eso no necesita Cloud Run, Firestore ni variables de
entorno: solo el sitio estático.

---

## 1. Arquitectura

```
┌──────────────────────────────────────────────────────────┐
│              GOOGLE CLOUD PROJECT                         │
│            stalwart-coast-439901-d0                       │
├──────────────────────────────────────────────────────────┤
│   Firebase Hosting — sitio mihojadevidahoy                  │
│   build estático en dist/cv-ats/browser                   │
│   SPA: todas las rutas → /index.html                      │
└──────────────────────────────────────────────────────────┘
```

### URLs de producción

| Servicio | URL |
|----------|-----|
| Sitio | https://mihojadevidahoy.web.app |
| Consola Firebase | https://console.firebase.google.com/project/stalwart-coast-439901-d0/hosting/sites |

> El dominio gratuito de Hosting siempre es `<sitio>.web.app`: los sitios son
> únicos a nivel global en Firebase y no se pueden renombrar, por eso el sitio
> se creó con el id `mihojadevidahoy`.

---

## 2. Prerrequisitos

```bash
gcloud --version
gcloud auth login          # cuenta con permisos sobre el proyecto
node --version             # >= 20 (para el build)
npm --version
```

No hace falta instalar `firebase-tools`: el despliegue usa la API REST de
Firebase Hosting con el token de `gcloud`.

Permisos necesarios: `roles/firebasehosting.admin` y
`roles/serviceusage.serviceUsageConsumer` (para el proyecto de cuota).

---

## 3. Despliegue

### Despliegue completo

```bash
./deploy.sh
```

Hace `npm run build` (`ng build`, configuración production) y publica
`dist/cv-ats/browser` en el sitio `mihojadevidahoy`.

### Solo publicar un build existente

```bash
./deploy.sh no-build
```

### Equivalente manual

```bash
npm run build
TOKEN="$(gcloud auth print-access-token)" node scripts/deploy-hosting.mjs
```

### Alternativa con la CLI de Firebase

```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only hosting --project stalwart-coast-439901-d0
```

`firebase.json` y `.firebaserc` ya apuntan al sitio y al proyecto correctos.

---

## 4. Qué hace `scripts/deploy-hosting.mjs`

Misma mecánica que `turnobot/scripts/deploy-hosting.mjs`:

1. Lee todos los archivos de `dist/cv-ats/browser`.
2. Calcula el hash SHA-256 del contenido gzip de cada uno.
3. Crea una nueva versión en Hosting (`versions`).
4. `populateFiles` y sube solo los hashes que el servidor no tiene
   (el resto se reutiliza; subidas incrementales).
5. Marca la versión como `FINALIZED` con la regla de rewrite
   `** → /index.html` (para que `/editor` funcione al recargar).
6. Publica la versión en el canal `live`.

Variables opcionales: `SITE` y `PUBLIC_DIR`.

---

## 5. Verificación

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://mihojadevidahoy.web.app/
curl -s -o /dev/null -w "%{http_code}\n" https://mihojadevidahoy.web.app/editor
```

Ambas rutas deben responder `200 text/html` con el `index.html` de la app
(la segunda es la prueba del rewrite de SPA).

Versiones publicadas:

```bash
TOKEN="$(gcloud auth print-access-token)"
curl -s -H "Authorization: Bearer $TOKEN" \
  -H "x-goog-user-project: stalwart-coast-439901-d0" \
  "https://firebasehosting.googleapis.com/v1beta1/projects/stalwart-coast-439901-d0/sites/mihojadevidahoy/versions?pageSize=5"
```

---

## 6. Dominio propio (opcional)

```bash
TOKEN="$(gcloud auth print-access-token)"
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "x-goog-user-project: stalwart-coast-439901-d0" \
  -H "Content-Type: application/json" \
  "https://firebasehosting.googleapis.com/v1beta1/projects/stalwart-coast-439901-d0/sites/mihojadevidahoy/domains?domainId=tudominio.com" -d '{}'
```

Después agrega los registros DNS (`A`/`TXT`) que devuelva la API o la consola
de Firebase Hosting.

---

## 7. Notas

- No hay secretos: el sitio no usa backend, API keys ni variables de entorno.
- Los borradores del usuario viven en `localStorage`; el despliegue no afecta datos.
- El build usa `<base href="/">`; si algún día se publica en un subdirectorio
  hay que recompilar con `--base-href`.
- Rollback: en la consola de Hosting se puede reponer una versión anterior en
  el canal `live`, o publicar de nuevo con `./deploy.sh no-build` desde el
  commit anterior.

## Archivos de infraestructura

| Archivo | Descripción |
|---------|-------------|
| `deploy.sh` | Build + publicación en Firebase Hosting |
| `scripts/deploy-hosting.mjs` | Deploy por API REST (sin CLI de Firebase) |
| `firebase.json` | Configuración de Hosting (sitio, public, rewrites, caché) |
| `.firebaserc` | Proyecto GCP por defecto para la CLI de Firebase |
