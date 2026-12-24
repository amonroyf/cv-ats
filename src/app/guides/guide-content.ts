export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  after?: string;
}

export interface Guide {
  slug: string;
  eyebrow: string;
  title: string;
  seoTitle: string;
  description: string;
  lede: string;
  sections: GuideSection[];
}

const ATS: Guide = {
  slug: 'hoja-de-vida-ats',
  eyebrow: 'Formato y estructura',
  title: 'Cómo hacer una hoja de vida que pase los filtros ATS',
  seoTitle: 'Cómo hacer una hoja de vida para ATS (Chile): formato y estructura',
  description:
    'Guía práctica para armar una hoja de vida legible por los filtros ATS: una columna, fechas claras y logros con números. Ejemplos y checklist para Chile.',
  lede:
    'Antes de que un reclutador te vea, un programa intenta leer tu archivo. Esta guía explica qué revisa ese programa, qué formato evita las causas documentadas de fallo de parseo y cómo estructurar cada sección para que no se pierda información en el camino.',
  sections: [
    {
      heading: 'Qué es un ATS y qué hace con tu archivo',
      paragraphs: [
        'Un ATS (Applicant Tracking System) es el software donde las empresas reciben las postulaciones. Cuando subes tu hoja de vida, el sistema abre el archivo e intenta extraer datos: nombre, correo, teléfono, cargos anteriores, empresas, fechas, estudios y habilidades.',
        'Ese texto se guarda como una ficha. Si el archivo es difícil de leer, la ficha queda incompleta: un cargo aparece como parte de la descripción, las fechas se pierden o el teléfono se mezcla con el RUT. El reclutador ve una ficha vacía aunque tu experiencia esté completa en el papel.',
        'Por eso el objetivo no es un diseño llamativo, sino un archivo donde el orden de lectura sea obvio: de arriba hacia abajo, de izquierda a derecha, sin elementos que desvíen la extracción.',
      ],
    },
    {
      heading: 'El formato que evita las causas documentadas de fallo de parseo',
      paragraphs: [
        'Estos puntos cubren las causas de fallo de parseo que documentan los propios fabricantes de ATS (Greenhouse, Workday, Personio) y las guías universitarias. Ningún formato garantiza el resultado en todos los sistemas, pero este elimina los riesgos conocidos:',
      ],
      bullets: [
        'Una sola columna. Dos columnas o barra lateral confunden el orden de lectura y suelen mezclar la sección de habilidades con la de experiencia.',
        'PDF con texto real. Si el archivo se generó como imagen o escaneo, no hay texto que leer. Puedes comprobarlo intentando seleccionar una frase con el mouse.',
        'Fuente estándar entre 10 y 12 pt. Arial, Calibri, Helvetica o similares. Los tamaños menores a 10 pt se leen mal en pantalla y en impresión.',
        'Sin tabla, cuadros de texto, encabezados de página ni saltos de sección complicados. Todo eso es donde la extracción se rompe.',
        'Sin foto, edad, estado civil ni RUT. Además de ser difícil de procesar, abre la puerta a filtros que no te convienen.',
        'Nombres de sección clásicos: Experiencia, Formación, Habilidades. Un título ingenioso como «Mi camino» no le dice nada al sistema.',
      ],
      after:
        'Si el portal de la empresa pide pegar el texto en un formulario, usa la versión en texto plano: es la misma información, sin ninguna capa de formato.',
    },
    {
      heading: 'El orden de las secciones',
      paragraphs: [
        'El orden importa porque los primeros bloques se leen con más atención, tanto por la máquina como por la persona. Para alguien con experiencia, este orden funciona casi siempre:',
      ],
      bullets: [
        'Encabezado: nombre completo, cargo objetivo, ciudad, teléfono, correo y LinkedIn.',
        'Perfil: dos o tres líneas con tu especialidad, años de experiencia y el tipo de resultado que entregas.',
        'Experiencia: del trabajo más reciente al más antiguo, con dos a cuatro viñetas por cargo.',
        'Formación: título, institución y año de término.',
        'Habilidades: agrupadas por categoría, no una lista suelta de veinte palabras.',
        'Idiomas y certificaciones: con el nivel explícito (básico, intermedio, avanzado, nativo).',
      ],
      after:
        'Si estás recién titulado y tu experiencia es corta, sube Formación y Proyectos por sobre Experiencia. Lo importante es que el bloque más fuerte quede arriba.',
    },
    {
      heading: 'Fechas, cargos y empresas',
      paragraphs: [
        'Las fechas son el dato que más se pierde. Escribe el mes y el año con el mismo formato en todo el documento: «Marzo 2022 - Noviembre 2024» (o «Actualidad» para el trabajo vigente). Mezclar «2022», «mar-22» y «marzo del 2022» complica el cálculo de años de experiencia.',
        'La empresa va primero y el cargo después, separados por un guion; debajo van las fechas y la ciudad separadas por un punto medio. Usa el nombre comercial que la gente reconoce, acompañado del rubro si no es conocido: «Retail Andino (retail) — Analista de Datos».',
        'Para tu trabajo actual, indica «Actualidad» en la fecha de término. Escribir «presente», «hoy» o dejar el campo vacío suele leerse como un dato faltante.',
      ],
    },
    {
      heading: 'Cómo redactar logros con números',
      paragraphs: [
        'Una lista de tareas describe el cargo; un logro describe tu aporte. La fórmula más simple es: logré X, medido por Y, mediante Z.',
        'Ejemplo débil: «Encargado de inventario». Ejemplo con logros: «Reduje las diferencias de inventario de 4,2 % a 0,8 % en seis meses, implementando un conteo cíclico semanal en tres bodegas».',
        'No necesitas cifras perfectas ni confidenciales: un porcentaje aproximado, un plazo, un monto o un volumen de personas alcanza. Si no tienes el número exacto, usa uno defendible en una entrevista.',
        'Dos o tres viñetas bien escritas por cargo valen más que ocho genéricas. Un ATS también mide extensión: una hoja de vida de una o dos páginas, con viñetas que caben en dos líneas, se lee mejor.',
      ],
    },
    {
      heading: 'Errores frecuentes en Chile',
      paragraphs: [
        'De lo que más se repite en postulaciones locales:',
      ],
      bullets: [
        'Poner «Currículum Vitae» como título: ocupa la primera línea donde debería ir tu nombre y tu cargo.',
        'Incluir RUT, fecha de nacimiento o estado civil en el encabezado.',
        'Usar plantillas de dos columnas descargadas de internet.',
        'Dejar «Disponibilidad: inmediata» en vez de una ciudad y un correo que se puedan leer.',
        'Enviar un PDF de más de 2 MB generado desde una foto o un escaneo. Algunos portales chilenos rechazan el archivo por peso.',
        'Nombrar el archivo «cv final final (2).pdf» en vez de «Nombre-Apellido-Cargo.pdf».',
      ],
    },
    {
      heading: 'Checklist antes de enviar',
      paragraphs: ['Revisa estos seis puntos en menos de dos minutos:'],
      bullets: [
        'Abre el PDF y confirma que puedes seleccionar el texto.',
        'Busca tu teléfono y tu correo: deben estar escritos como texto, no dentro de una imagen.',
        'Verifica que cada cargo tenga empresa y fechas en el mismo formato.',
        'Comprueba que cada viñeta tenga un verbo de acción y, si puedes, un resultado.',
        'Pega el texto en un bloc de notas: si se lee en orden, el ATS también podrá leerlo.',
        'Revisa que el archivo pese menos de 2 MB y que el nombre incluya tu nombre y el cargo.',
      ],
      after:
        'En el editor de esta herramienta puedes ver el texto exacto que leerá la máquina en la pestaña «Texto ATS», con avisos de secciones vacías, fechas incompletas y viñetas demasiado largas.',
    },
  ],
};

const KEYWORDS: Guide = {
  slug: 'palabras-clave-ats',
  eyebrow: 'Optimización',
  title: 'Palabras clave: cómo adaptar tu hoja de vida a cada oferta',
  seoTitle: 'Palabras clave para tu CV: cómo adaptarlo a cada oferta (ATS)',
  description:
    'Cómo extraer las palabras clave de una oferta de trabajo y dónde ponerlas en tu hoja de vida sin sonar artificial. Ejemplos antes y después para Chile.',
  lede:
    'Dos personas con la misma experiencia pueden tener resultados distintos solo por cómo describieron su trabajo. Esta guía muestra cómo leer una oferta, qué palabras repetir y dónde ponerlas para que el filtro te encuentre.',
  sections: [
    {
      heading: 'Por qué las palabras clave deciden si te llaman',
      paragraphs: [
        'Cuando una empresa publica un cargo, el ATS guarda la oferta junto a las postulaciones. El reclutador casi nunca lee todas: filtra por palabras del aviso —el cargo, la herramienta, la certificación— y revisa solo las fichas que aparecen.',
        'Si tu hoja de vida dice «manejo de planillas» y la oferta pide «Excel avanzado», para el sistema son cosas distintas. La experiencia está, pero no coincide con el término que se está buscando.',
        'Adaptar no es inventar: es nombrar lo que ya hiciste con las palabras que usa la empresa. Un mismo trabajo se puede describir de cinco formas, y conviene elegir la que se entiende en esa industria.',
      ],
    },
    {
      heading: 'Cómo leer la oferta en cinco minutos',
      paragraphs: [
        'Antes de escribir, subraya en el aviso cuatro tipos de términos:',
      ],
      bullets: [
        'El título exacto del cargo, tal como aparece en la publicación.',
        'Las herramientas y tecnologías: SAP, Excel, Python, SQL, Photoshop, inglés B2.',
        'Los verbos de la descripción: coordinar, negociar, auditar, supervisar, automatizar.',
        'Los requisitos excluyentes y deseables: años de experiencia, licencias, certificaciones, disponibilidad para viajar.',
      ],
      after:
        'Ese listado es tu objetivo. Si un término aparece tres veces en la oferta, es una palabra clave importante; si aparece una vez y es un detalle menor, no vale la pena forzarlo.',
    },
    {
      heading: 'Dónde ponerlas sin que suene artificial',
      paragraphs: [
        'La misma palabra clave vale más en un contexto que en una lista. Este es el orden de impacto:',
      ],
      bullets: [
        'Cargo objetivo, bajo tu nombre: el título exacto de la oferta, si es el que buscas.',
        'Perfil: una o dos menciones naturales con años de experiencia y especialidad.',
        'Viñetas de experiencia: el mejor lugar, porque une la palabra clave con un resultado.',
        'Habilidades: agrupadas por categoría, para que la lectura sea clara.',
        'Formación y certificaciones: con el nombre oficial del curso o la licencia.',
      ],
      after:
        'Lo que no funciona: una nube de veinte palabras al final del documento, texto blanco escondido o repetir el término en cada línea. El sistema detecta la repetición excesiva y el reclutador también.',
    },
    {
      heading: 'Variantes, siglas y género',
      paragraphs: [
        'Un ATS sencillo busca coincidencias literales, así que conviene cubrir las variantes razonables:',
      ],
      bullets: [
        'Género: «Analista» cubre «analista»; si el aviso dice «asistente administrativa», incluye también la forma neutra en otra línea.',
        'Siglas: escribe la sigla y su significado la primera vez («RRHH (Recursos Humanos)»).',
        'Sinónimos: «atención al cliente» y «servicio al cliente» pueden coexistir si son ciertos.',
        'Idiomas: «inglés avanzado (C1)» es más útil que solo «inglés».',
      ],
      after:
        'No traduzcas tus cargos al inglés si postulas en español: pierdes la coincidencia y ganas confusión.',
    },
    {
      heading: 'Un ejemplo antes y después',
      paragraphs: [
        'Oferta: «Analista de Operaciones — manejo de Excel avanzado, SAP y reportes de KPI para el área de logística».',
        'Antes: «Encargado de operaciones. Responsable de reportes y control de procesos internos».',
        'Después: «Analista de Operaciones · Logística. Automaticé reportes de KPI en Excel avanzado (tablas dinámicas y Power Query), reduciendo el cierre mensual de cinco a dos días. Extracción de datos desde SAP para el control de despachos».',
        'La segunda versión conserva el mismo trabajo, pero contiene las cuatro palabras clave de la oferta dentro de frases con resultados verificables.',
      ],
    },
    {
      heading: 'Qué no hacer nunca',
      paragraphs: ['Tres atajos que se pagan caro:'],
      bullets: [
        'Mentir sobre una herramienta o un nivel de idioma: la entrevista técnica lo descubre en la primera pregunta.',
        'Copiar la oferta completa en el perfil: se nota y resta credibilidad.',
        'Usar la misma hoja de vida para todas las postulaciones: es la razón más común por la que alguien con buena experiencia no recibe llamadas.',
      ],
      after:
        'Con dos minutos por postulación —cambiar el cargo objetivo, ajustar tres viñetas y reordenar habilidades— la coincidencia mejora sin reescribir el documento completo.',
    },
    {
      heading: 'Cómo comprobar que quedó lista',
      paragraphs: [
        'Pega la oferta en el editor: la pestaña de análisis compara las palabras de la descripción con el contenido visible de tu hoja de vida y te muestra las que faltan, separadas por sección.',
        'Después abre «Texto ATS» y lee el documento como lo haría la máquina. Si el orden se entiende y las palabras clave aparecen en contexto, ya no queda nada que ajustar en el archivo.',
      ],
    },
  ],
};

export const GUIDES: Record<string, Guide> = {
  [ATS.slug]: ATS,
  [KEYWORDS.slug]: KEYWORDS,
};

export const GUIDE_SLUGS = Object.keys(GUIDES);
