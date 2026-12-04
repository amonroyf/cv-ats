import { AngularAppEngine, createRequestHandler } from '@angular/ssr';

// El sitio se publica como archivos estáticos (outputMode: "static"). Este handler
// solo lo usa el build para prerenderizar las rutas; en producción no hay servidor
// Node ni Express, Firebase Hosting entrega el HTML ya generado.
const angularApp = new AngularAppEngine();

export const reqHandler = createRequestHandler(async (request: Request) => {
  const response = await angularApp.handle(request);
  return response ?? new Response('No encontrado', { status: 404 });
});
