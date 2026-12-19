export type PlaceId = 'hall' | 'crystals' | 'stairs' | 'archives' | 'achievements' | 'owl';

export type Vec3 = [number, number, number];

export interface Profile {
  name: string;
  title: string;
  tagline: string;
  location: string;
  email: string;
  summary: string[];
  facts: { value: string; label: string }[];
  /** Leave a link empty ('') to hide it everywhere on the site. */
  links: { linkedin: string; github: string; leetcode: string };
  resume: string;
  languages: string[];
  coreCS: string[];
}

export interface Skill {
  name: string;
  /** ids of projects or experience entries where this skill was used */
  usedIn?: string[];
  /** how often Saloni uses it; shown only when filled in */
  level?: 'daily' | 'comfortable' | 'learning';
  /** one line on how Saloni uses it; shown only when filled in */
  note?: string;
}

export interface Discipline {
  id: string;
  name: string;
  motto: string;
  color: string;
  skills: Skill[];
}

export interface Experience {
  id: string;
  floor: string;
  hall: string;
  role: string;
  org: string;
  /** short name used in chips and links */
  short: string;
  location: string;
  period: string;
  kind: 'work' | 'education';
  bullets: string[];
  tech: string[];
}

export interface Project {
  id: string;
  name: string;
  tome: string;
  tagline: string;
  summary: string;
  bullets: string[];
  tech: string[];
  kind: 'personal' | 'production';
  links: { github?: string; demo?: string };
  /** drafts are kept in the data but not shown until their details are filled in */
  status: 'published' | 'draft';
}

export interface Achievement {
  id: string;
  artefact: string;
  title: string;
  description: string;
  kind: 'certification' | 'milestone';
  /** a page that verifies or shows it (opens in a new tab) */
  link?: string;
  /** who awarded it, e.g. "Amazon Web Services"; shown only when filled in */
  issuer?: string;
  /** when, e.g. "March 2025"; shown only when filled in */
  date?: string;
  /** an image (or PDF) of the certificate in public/certificates/, e.g. "/certificates/aws.jpg" */
  certificate?: string;
}

export interface Place {
  id: PlaceId;
  name: string;
  section: string;
  blurb: string;
  /** building position on the island (y = ground) */
  anchor: Vec3;
  /** camera framing when visiting */
  view: { dist: number; height: number; targetY: number };
  labelY: number;
  /** rune ring on the ground: local z offset (toward the front) and radius */
  ring: { z: number; r: number };
}
