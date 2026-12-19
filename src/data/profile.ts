import type { Profile } from '../types/content';

export const profile: Profile = {
  name: 'Saloni Asthana',
  title: 'Software Engineer',
  tagline: 'Full-stack & backend engineer building production apps, APIs and AI tools.',
  location: 'Noida, Uttar Pradesh',
  email: 'saloniasthana01@gmail.com',
  summary: [
    "I'm a software engineer with 1+ year of hands-on experience building and maintaining backend and full-stack applications, across industry and internship roles.",
    'At VahanHelp I independently build and run two production applications, VahanHelp.in and ParivahanMitra CRM, from the React interface to the Node.js APIs, third-party integrations and AWS deployment.',
    'Before that I built backend modules for an employee management system at CDAC Mohali, and a RAG-based medical chatbot as a Generative AI intern at IIIT Allahabad.',
  ],
  facts: [
    { value: '1+ yr', label: 'building production software' },
    { value: '2', label: 'production apps owned end to end' },
    { value: '200+', label: 'DSA problems solved' },
  ],
  // empty links stay hidden
  links: {
    linkedin: 'https://www.linkedin.com/in/saloniasthana/',
    github: 'https://github.com/saloniasthana',
    leetcode: 'https://leetcode.com/u/Saloni244/',
  },
  resume: '/Saloni-Asthana-Resume.pdf',
  languages: ['Java', 'JavaScript', 'TypeScript', 'Python', 'C', 'SQL'],
  coreCS: [
    'Data Structures & Algorithms',
    'OOP',
    'DBMS',
    'Operating Systems',
    'Computer Networks',
    'System Design',
  ],
};
