import type { Project } from '../types/content';

export const allProjects: Project[] = [
  {
    id: 'vahanhelp-apps',
    name: 'VahanHelp.in & ParivahanMitra CRM',
    tome: 'The Road Ledger',
    tagline: 'Production vehicle-services platform and CRM',
    summary:
      'Two production applications I build and maintain end to end at VahanHelp: the customer-facing vehicle services platform and the CRM the team runs on.',
    bullets: [
      'Vehicle-service workflows backed by RESTful APIs and business logic in Node.js, Express and MongoDB.',
      'Third-party integrations: Challan V2, RC Verification, Razorpay payments and WhatsApp messaging.',
      'OTP-based login and role-based access control (RBAC) for CRM users.',
      'Deployed and maintained on AWS EC2 and Amazon S3.',
    ],
    tech: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Razorpay', 'WhatsApp API', 'AWS'],
    kind: 'production',
    links: { demo: 'https://vahanhelp.in' },
    status: 'published',
  },
  {
    id: 'medibot',
    name: 'Medibot',
    tome: 'The Healing Codex',
    tagline: 'AI medical chatbot',
    summary:
      'A chatbot that answers medical questions with context-aware responses grounded in medical documents, built on a RAG architecture.',
    bullets: [
      'RAG pipeline with Qwen2.5-7B-Instruct for context-aware answers.',
      'PDF document processing, text chunking, embeddings and semantic search with LangChain, FAISS and Sentence Transformers.',
      'User authentication and persistent chat history in PostgreSQL for personalised conversations.',
    ],
    tech: ['Python', 'LangChain', 'FAISS', 'Hugging Face', 'Qwen2.5', 'Streamlit', 'PostgreSQL'],
    kind: 'personal',
    links: { github: 'https://github.com/saloniasthana/medibot', demo: 'https://medibot-saloni.streamlit.app/' },
    status: 'published',
  },
  {
    id: 'quickgpt',
    name: 'QuickGPT',
    tome: 'The Intelligence Grimoire',
    tagline: 'AI chat & image generation platform',
    summary:
      'A full-stack AI platform for text generation and AI-powered image generation, with accounts, chat history and paid credits.',
    bullets: [
      'Text generation with the Gemini API and AI image generation through ImageKit.',
      'JWT-based authentication, user management and persistent chat history in MongoDB.',
      'Stripe payments with credit-based usage for premium AI features.',
    ],
    tech: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Gemini API', 'ImageKit', 'Stripe', 'JWT'],
    kind: 'personal',
    links: {
      github: 'https://github.com/saloniasthana/Quick-gpt',
      demo: 'https://quick-gpt-zeta-ten.vercel.app/',
    },
    status: 'published',
  },
  {
    id: 'upskill',
    name: 'UpSkill',
    tome: 'The Learning Tome',
    tagline: 'MERN learning platform',
    summary: 'TODO(Saloni): what it does, who it is for.',
    bullets: [],
    tech: ['MongoDB', 'Express.js', 'React.js', 'Node.js'],
    kind: 'personal',
    links: {},
    status: 'draft',
  },
  {
    id: 'helpdesk',
    name: 'Enterprise Helpdesk SaaS',
    tome: "The Architect's Journal",
    tagline: 'Multi-role helpdesk platform',
    summary: 'TODO(Saloni): architecture, roles, workflows.',
    bullets: [],
    tech: [],
    kind: 'personal',
    links: {},
    status: 'draft',
  },
];

export const projects = allProjects.filter((p) => p.status === 'published');
