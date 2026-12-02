export type CvLanguage = 'es' | 'en';

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'skills'
  | 'education'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'volunteering'
  | 'languages'
  | 'references';

export interface CvHeader {
  fullName: string;
  role: string;
  location: string;
  phone: string;
  email: string;
  linkedin: string;
  github: string;
  website: string;
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  details: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  stack: string;
  link: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  year: string;
  link: string;
}

export interface Achievement {
  id: string;
  title: string;
  detail: string;
  year: string;
}

export interface Volunteer {
  id: string;
  role: string;
  organization: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface Reference {
  id: string;
  name: string;
  role: string;
  company: string;
  contact: string;
}

export interface CvData {
  schemaVersion: 1;
  id: string;
  docName: string;
  createdAt: string;
  updatedAt: string;
  language: CvLanguage;
  fontSize: number;
  header: CvHeader;
  summary: string;
  experience: Experience[];
  skills: SkillGroup[];
  education: Education[];
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  volunteering: Volunteer[];
  languages: LanguageItem[];
  references: Reference[];
  referencesOnRequest: boolean;
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
}

export interface DraftMeta {
  id: string;
  docName: string;
  updatedAt: string;
}

export type AtsCategoryKey = 'format' | 'content' | 'quality' | 'optimization';
export type AtsStatus = 'pass' | 'warn' | 'fail';

export interface AtsCheck {
  id: string;
  category: AtsCategoryKey;
  label: string;
  hint: string;
  weight: number;
  earned: number;
  status: AtsStatus;
}

export interface AtsCategory {
  key: AtsCategoryKey;
  label: string;
  earned: number;
  total: number;
  score: number;
}

export interface AtsReport {
  score: number;
  level: 'good' | 'mid' | 'low';
  categories: AtsCategory[];
  checks: AtsCheck[];
}

export const SECTION_KEYS: SectionKey[] = [
  'summary',
  'experience',
  'skills',
  'education',
  'projects',
  'certifications',
  'achievements',
  'volunteering',
  'languages',
  'references',
];
