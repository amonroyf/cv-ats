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

// Nombre del borrador de ejemplo. Incluye el rubro para que un borrador viejo
// guardado en el navegador no se confunda con la muestra actual.
export const SAMPLE_DOC_NAME = 'CV de ejemplo — Técnica en Enfermería';

export function createSampleCv(docName = SAMPLE_DOC_NAME): CvData {
  const cv = createEmptyCv(docName);
  cv.header = {
    fullName: 'Camila Andrea Fuentes Soto',
    role: 'Técnica en Enfermería — Supervisora de turnos',
    location: 'Santiago, Chile',
    phone: '+56 9 6543 2108',
    email: 'camila.fuentes@example.com',
    linkedin: 'linkedin.com/in/camila-fuentes-tens',
    github: '',
    website: '',
  };
  cv.summary =
    'Técnica en Enfermería con 6 años de experiencia en urgencias y hospitalización de pacientes adultos, con especialidad en control de signos vitales, administración de medicamentos, curaciones avanzadas y registro clínico electrónico. Historial comprobado en la reducción de errores de medicación, la estandarización de protocolos de curaciones y el acompañamiento a pacientes y familias durante el proceso de alta.';
  cv.experience = [
    {
      id: uid(),
      role: 'Técnica en Enfermería — Supervisora de turnos',
      company: 'Hospital Metropolitano Sur',
      location: 'Santiago, Chile',
      startDate: '2022-03',
      endDate: '',
      current: true,
      bullets: [
        'Supervisé el triage de más de 90 pacientes diarios en urgencias, priorizando los casos críticos y reduciendo la espera inicial en 18 minutos.',
        'Administré medicamentos y tratamientos indicados por el equipo médico, con registro inmediato en ficha electrónica y cero eventos adversos en 2024.',
        'Capacité a 12 técnicos nuevos en protocolos de asepsia, curaciones y manejo de residuos clínicos, con el 100% del grupo aprobado.',
        'Coordiné la derivación de pacientes a unidades de mayor complejidad, agilizando el traslado en 25% y reduciendo los reingresos a observación.',
      ],
    },
    {
      id: uid(),
      role: 'Técnica en Enfermería — Hospitalización',
      company: 'Clínica Los Aromos',
      location: 'Santiago, Chile',
      startDate: '2020-01',
      endDate: '2022-02',
      current: false,
      bullets: [
        'Mantuve el control de signos vitales y balance hídrico de 20 pacientes por turno, detectando a tiempo 9 deterioros que requirieron atención médica inmediata.',
        'Implementé un protocolo de curaciones y manejo de catéteres que disminuyó las infecciones asociadas a la atención en 30% durante 2021.',
        'Documenté la evolución de cada paciente en un formato único de cambio de turno, reduciendo los errores de traspaso de información en 40%.',
        'Acompañé a 35 familias durante el proceso de alta, explicando cuidados en casa, señales de alerta y controles posteriores.',
      ],
    },
    {
      id: uid(),
      role: 'Técnica en Enfermería — Atención primaria',
      company: 'CESFAM Plaza Norte',
      location: 'Santiago, Chile',
      startDate: '2019-02',
      endDate: '2019-12',
      current: false,
      bullets: [
        'Ejecuté el control de pacientes crónicos del programa cardiovascular, completando 240 controles en el año y mejorando la adherencia al tratamiento en 22%.',
        'Verifiqué la entrega de medicamentos en farmacia comunitaria, corrigiendo 15 inconsistencias de stock antes del cierre mensual.',
        'Guié a 60 usuarios en la toma de exámenes y trámites de derivación, reduciendo las citas perdidas en 30%.',
        'Generé material educativo para 3 talleres comunitarios de alimentación y autocuidado, con 80 participantes en total.',
      ],
    },
  ];
  cv.skills = [
    {
      id: uid(),
      category: 'Cuidado de pacientes',
      items: [
        'Control de signos vitales',
        'Administración de medicamentos',
        'Curaciones avanzadas',
        'Manejo de catéteres',
        'Movilización y cambios de posición',
      ],
    },
    {
      id: uid(),
      category: 'Urgencias',
      items: ['Triage', 'Reanimación cardiopulmonar (RCP)', 'Manejo de vía aérea', 'Monitorización de pacientes críticos'],
    },
    {
      id: uid(),
      category: 'Registro clínico',
      items: ['Ficha clínica electrónica', 'Balance hídrico', 'Registro de enfermería', 'Trazabilidad de muestras'],
    },
    {
      id: uid(),
      category: 'Prevención de infecciones',
      items: [
        'Asepsia y antisepsia',
        'Manejo de residuos clínicos',
        'Lavado de manos clínico',
        'Elementos de protección personal',
      ],
    },
    {
      id: uid(),
      category: 'Habilidades transversales',
      items: ['Atención humanizada', 'Educación al paciente', 'Trabajo en turnos', 'Excel básico'],
    },
  ];
  cv.education = [
    {
      id: uid(),
      degree: 'Técnico en Enfermería de Nivel Superior',
      institution: 'Centro de Formación Técnica Los Andes',
      location: 'Santiago, Chile',
      startDate: '2017-03',
      endDate: '2019-12',
      details: '',
    },
    {
      id: uid(),
      degree: 'Licencia de Educación Media',
      institution: 'Liceo Bicentenario de Ñuñoa',
      location: 'Santiago, Chile',
      startDate: '2013-03',
      endDate: '2016-12',
      details: '',
    },
  ];
  cv.projects = [
    {
      id: uid(),
      name: 'Taller de autocuidado para pacientes con diabetes',
      description:
        'Programa de 6 sesiones para enseñar control de glicemia, cuidado de los pies y alimentación, con material impreso en lectura fácil.',
      stack: 'Educación al paciente, material didáctico, trabajo con familias',
      link: '',
    },
  ];
  cv.certifications = [
    {
      id: uid(),
      name: 'Reanimación cardiopulmonar básica (RCP)',
      issuer: 'American Heart Association',
      year: '2024',
      link: '',
    },
    {
      id: uid(),
      name: 'Manejo de residuos de establecimientos de atención de salud',
      issuer: 'Seremi de Salud',
      year: '2023',
      link: '',
    },
    {
      id: uid(),
      name: 'Triage y atención inicial del paciente crítico',
      issuer: 'Universidad de Chile',
      year: '2022',
      link: '',
    },
  ];
  cv.achievements = [
    {
      id: uid(),
      title: 'Reconocimiento por cero eventos adversos de medicación durante 2024',
      detail: 'Otorgado por la Dirección de Enfermería del Hospital Metropolitano Sur.',
      year: '2024',
    },
    {
      id: uid(),
      title: 'Expositora en la jornada de buenas prácticas de enfermería',
      detail: 'Presentación del protocolo de curaciones avanzadas en atención primaria.',
      year: '2023',
    },
  ];
  cv.volunteering = [
    {
      id: uid(),
      role: 'Voluntaria en operativos de salud rural',
      organization: 'Cruz Roja Chilena — Filial Ñuñoa',
      startDate: '2021-01',
      endDate: '',
      bullets: [
        'Realicé curaciones y control de signos vitales a 150 personas en operativos rurales de la Región de Valparaíso.',
        'Capacité a vecinos en primeros auxilios básicos y reconocimiento de signos de alarma.',
      ],
    },
  ];
  cv.languages = [
    { id: uid(), name: 'Español', level: 'Nativo' },
    { id: uid(), name: 'Inglés', level: 'B1 — lectura técnica y conversación básica' },
  ];
  cv.references = [];
  cv.referencesOnRequest = true;
  return cv;
}
