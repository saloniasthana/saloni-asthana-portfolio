import type { Achievement } from '../types/content';

export const achievements: Achievement[] = [
  {
    id: 'production',
    artefact: "The Builder's Key",
    title: 'Two production apps, owned end to end',
    description:
      'Independently build and maintain VahanHelp.in and ParivahanMitra CRM, from interface to API to AWS deployment.',
    kind: 'milestone',
  },
  {
    id: 'dsa',
    artefact: 'The Orb of Two Hundred Trials',
    title: '200+ DSA problems solved',
    description:
      'Solved 200+ data structures and algorithms problems across coding platforms, sharpening problem-solving and analytical skills.',
    kind: 'milestone',
  },
  {
    id: 'leetcode',
    artefact: 'The Ember of Consistency',
    title: 'LeetCode 50 Days Badge',
    description: 'Earned by consistently solving coding problems and practising core algorithms.',
    kind: 'certification',
    link: 'https://leetcode.com/u/Saloni244/',
  },
  {
    id: 'genai',
    artefact: "The Oracle's Seal",
    title: 'Generative AI certification',
    description: 'Certified in Generative AI concepts: LLMs, prompt engineering and practical AI applications.',
    kind: 'certification',
  },
  {
    id: 'aws',
    artefact: 'The Cloudstone',
    title: 'AWS Cloud training',
    description:
      'Completed AWS Cloud training covering cloud computing concepts and core AWS services, including EC2, S3 and IAM.',
    kind: 'certification',
  },
];
