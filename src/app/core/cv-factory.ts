import { CvData, SECTION_KEYS } from '../models/cv.model';

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyCv(docName = 'Mi CV'): CvData {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: uid(),
    docName,
    createdAt: now,
    updatedAt: now,
    language: 'es',
    fontSize: 11,
    header: {
      fullName: '',
      role: '',
      location: '',
      phone: '',
      email: '',
      linkedin: '',
      github: '',
      website: '',
    },
    summary: '',
    experience: [],
    skills: [],
    education: [],
    projects: [],
    certifications: [],
    achievements: [],
    volunteering: [],
    languages: [],
    references: [],
    referencesOnRequest: true,
    sectionOrder: [...SECTION_KEYS],
    hiddenSections: [],
  };
}

export function createSampleCv(docName = 'CV de ejemplo'): CvData {
  const cv = createEmptyCv(docName);
  cv.header = {
    fullName: 'María Fernanda Ríos',
    role: 'Desarrolladora Full Stack Senior',
    location: 'Bogotá, Colombia',
    phone: '+57 300 123 4567',
    email: 'maria.rios@example.com',
    linkedin: 'linkedin.com/in/maria-rios',
    github: 'github.com/mariarios',
    website: '',
  };
  cv.summary =
    'Desarrolladora Full Stack Senior con más de 6 años de experiencia diseñando y construyendo aplicaciones empresariales con Java, Spring Boot y Angular. Especializada en APIs REST, microservicios y bases de datos PostgreSQL, con experiencia en Google Cloud Platform, automatización de despliegues y observabilidad. Historial comprobado en la reducción de tiempos de procesamiento, la automatización de tareas manuales y el liderazgo técnico de equipos distribuidos.';
  cv.experience = [
    {
      id: uid(),
      role: 'Líder Técnica Full Stack',
      company: 'Banco Andino',
      location: 'Bogotá, Colombia',
      startDate: '2023-02',
      endDate: '',
      current: true,
      bullets: [
        'Lideré la modernización de la originación de créditos con Java 17, Spring Boot y GCP Workflows, reduciendo el tiempo de procesamiento en 42%.',
        'Diseñé 8 microservicios en Go y Java que procesan más de 120.000 solicitudes mensuales con una disponibilidad de 99,95%.',
        'Implementé pruebas unitarias y de integración que disminuyeron los defectos en producción en 35% durante el primer semestre.',
        'Automaticé la validación de consistencia de datos en PostgreSQL, eliminando 20 horas mensuales de revisión manual.',
        'Coordiné a 5 desarrolladores, definiendo estándares de código, revisiones entre pares y documentación técnica.',
        'Instrumenté telemetría de negocio en Cloud Logging para auditar cada etapa del flujo de originación.',
      ],
    },
    {
      id: uid(),
      role: 'Desarrolladora Full Stack',
      company: 'Sinteg',
      location: 'Bogotá, Colombia',
      startDate: '2021-07',
      endDate: '2023-01',
      current: false,
      bullets: [
        'Desarrollé módulos de nómina con C#/.NET y Angular, atendiendo a más de 3.000 usuarios activos.',
        'Integré APIs REST y OData con sistemas contables, reduciendo el tiempo de conciliación en 25%.',
        'Corregí más de 150 defectos mediante análisis de causa raíz y validación de datos en SQL.',
        'Escribí pruebas unitarias con xUnit y Moq, elevando la cobertura del módulo de cálculo a 80%.',
      ],
    },
    {
      id: uid(),
      role: 'Desarrolladora Backend Junior',
      company: 'DataSoluciones',
      location: 'Remoto',
      startDate: '2019-01',
      endDate: '2021-06',
      current: false,
      bullets: [
        'Construí servicios REST en Java y Spring Boot para clientes del sector financiero.',
        'Optimicé consultas SQL y reduje el tiempo de generación de reportes de 12 a 3 minutos.',
        'Documenté 15 endpoints y automaticé pruebas de humo con Postman.',
      ],
    },
  ];
  cv.skills = [
    { id: uid(), category: 'Backend', items: ['Java', 'Spring Boot', 'Go', 'C#/.NET'] },
    { id: uid(), category: 'Frontend', items: ['Angular', 'TypeScript', 'HTML', 'CSS'] },
    { id: uid(), category: 'Bases de datos', items: ['PostgreSQL', 'SQL Server', 'Oracle'] },
    {
      id: uid(),
      category: 'Cloud y DevOps',
      items: ['Google Cloud Platform', 'GCP Workflows', 'Cloud Logging', 'Docker', 'GitHub Actions'],
    },
    {
      id: uid(),
      category: 'Calidad',
      items: ['Pruebas unitarias', 'JUnit', 'xUnit', 'Moq', 'Análisis de causa raíz'],
    },
    { id: uid(), category: 'Herramientas', items: ['Git', 'Jira', 'Postman', 'Kiwi TCMS'] },
  ];
  cv.education = [
    {
      id: uid(),
      degree: 'Especialización en Ingeniería de Software',
      institution: 'Universidad Distrital Francisco José de Caldas',
      location: 'Bogotá, Colombia',
      startDate: '2023-01',
      endDate: '2024-12',
      details: '',
    },
    {
      id: uid(),
      degree: 'Ingeniería de Sistemas',
      institution: 'Universidad de Cundinamarca',
      location: 'Cundinamarca, Colombia',
      startDate: '2015-01',
      endDate: '2020-12',
      details: '',
    },
  ];
  cv.projects = [
    {
      id: uid(),
      name: 'Portal de originación de créditos',
      description:
        'Plataforma de microservicios que automatiza la evaluación y el desembolso de créditos, con trazabilidad por etapa y reintentos automáticos.',
      stack: 'Go, Java, GCP Workflows, PostgreSQL',
      link: 'github.com/mariarios/originacion',
    },
    {
      id: uid(),
      name: 'Observabilidad de flujos financieros',
      description:
        'Tablero de telemetría de negocio sobre Cloud Logging para detectar cuellos de botella y errores en procesos críticos.',
      stack: 'Python, BigQuery, Cloud Logging',
      link: '',
    },
  ];
  cv.certifications = [
    {
      id: uid(),
      name: 'Professional Cloud Developer',
      issuer: 'Google Cloud',
      year: '2024',
      link: '',
    },
    {
      id: uid(),
      name: 'Scrum Master Certified',
      issuer: 'Scrum Alliance',
      year: '2022',
      link: '',
    },
  ];
  cv.achievements = [
    {
      id: uid(),
      title: "Ponente en DevFest Bogotá 2024: 'Orquestación de flujos con GCP Workflows'",
      detail: 'Presentación sobre patrones de orquestación y observabilidad para equipos de plataforma.',
      year: '2024',
    },
    {
      id: uid(),
      title: 'Reconocimiento interno por reducción de 40% en incidentes críticos',
      detail: 'Otorgado por el área de Operaciones del Banco Andino.',
      year: '2023',
    },
  ];
  cv.volunteering = [
    {
      id: uid(),
      role: 'Mentora de mujeres en tecnología',
      organization: 'Colombia Tech',
      startDate: '2022-03',
      endDate: '',
      bullets: [
        'Acompañé a 12 mujeres en su transición a desarrollo de software durante 4 cohortes.',
        'Diseñé un plan de estudio de 12 semanas enfocado en fundamentos de programación y entrevistas técnicas.',
      ],
    },
  ];
  cv.languages = [
    { id: uid(), name: 'Español', level: 'Nativo' },
    { id: uid(), name: 'Inglés', level: 'B2 — lectura, escritura y conversación técnica' },
  ];
  cv.references = [];
  cv.referencesOnRequest = true;
  return cv;
}
