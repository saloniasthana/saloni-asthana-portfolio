/**
 * Architecture diagrams for the case studies, as data: boxes on a 400-wide grid,
 * arrows between them, and optional dashed groups. Drawn only from what each
 * project's description states. TODO(Saloni): check each one matches reality.
 */
export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w?: number;
  /** service = ours, external = a third-party API, store = a database or storage, actor = a person */
  kind?: 'service' | 'external' | 'store' | 'actor';
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface DiagramGroup {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** where the group's caption sits inside it (default: top left) */
  labelAt?: 'top' | 'bottom';
}

export interface Diagram {
  title: string;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  groups?: DiagramGroup[];
}

export const diagrams: Record<string, Diagram> = {
  'vahanhelp-apps': {
    title: 'Two apps, one API',
    height: 300,
    groups: [{ label: 'Deployed on AWS EC2 · Amazon S3', x: 8, y: 68, w: 384, h: 156, labelAt: 'bottom' }],
    nodes: [
      { id: 'cust', label: 'Customers', x: 20, y: 14, w: 150, kind: 'actor' },
      { id: 'team', label: 'CRM team', x: 230, y: 14, w: 150, kind: 'actor' },
      { id: 'web', label: 'VahanHelp.in', sub: 'React', x: 20, y: 86, w: 150 },
      { id: 'crm', label: 'ParivahanMitra CRM', sub: 'React · OTP login · RBAC', x: 230, y: 86, w: 150 },
      { id: 'api', label: 'REST API', sub: 'Node.js · Express', x: 115, y: 156, w: 170 },
      { id: 'db', label: 'MongoDB', x: 20, y: 240, w: 110, kind: 'store' },
      { id: 'gov', label: 'Challan V2', sub: 'RC Verification', x: 145, y: 240, w: 130, kind: 'external' },
      { id: 'pay', label: 'Razorpay', sub: 'WhatsApp API', x: 290, y: 240, w: 100, kind: 'external' },
    ],
    edges: [
      { from: 'cust', to: 'web' },
      { from: 'team', to: 'crm' },
      { from: 'web', to: 'api' },
      { from: 'crm', to: 'api' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'gov' },
      { from: 'api', to: 'pay' },
    ],
  },
  medibot: {
    title: 'Retrieval-augmented answers',
    height: 300,
    groups: [{ label: 'Indexing the documents', x: 8, y: 8, w: 384, h: 74 }],
    nodes: [
      { id: 'pdf', label: 'Medical PDFs', x: 18, y: 30, w: 100, kind: 'store' },
      { id: 'chunk', label: 'Chunking', sub: 'LangChain', x: 140, y: 30, w: 110 },
      { id: 'embed', label: 'Embeddings', sub: 'Sentence Transformers', x: 272, y: 30, w: 112 },
      { id: 'user', label: 'User', sub: 'sign-in', x: 18, y: 120, w: 100, kind: 'actor' },
      { id: 'ui', label: 'Chat UI', sub: 'Streamlit', x: 140, y: 120, w: 110 },
      { id: 'faiss', label: 'Semantic search', sub: 'FAISS index', x: 272, y: 120, w: 112, kind: 'store' },
      { id: 'pg', label: 'PostgreSQL', sub: 'accounts · chat history', x: 18, y: 222, w: 130, kind: 'store' },
      { id: 'llm', label: 'Qwen2.5-7B-Instruct', sub: 'question + retrieved context', x: 200, y: 222, w: 184, kind: 'external' },
    ],
    edges: [
      { from: 'pdf', to: 'chunk' },
      { from: 'chunk', to: 'embed' },
      { from: 'embed', to: 'faiss' },
      { from: 'user', to: 'ui' },
      { from: 'ui', to: 'faiss', label: 'query' },
      { from: 'faiss', to: 'llm', label: 'context' },
      { from: 'ui', to: 'llm' },
      { from: 'ui', to: 'pg' },
    ],
  },
  quickgpt: {
    title: 'One API, three outside services',
    height: 270,
    nodes: [
      { id: 'user', label: 'User', x: 20, y: 14, w: 100, kind: 'actor' },
      { id: 'client', label: 'Web app', sub: 'React', x: 150, y: 14, w: 230 },
      { id: 'api', label: 'API', sub: 'Node.js · Express · JWT auth', x: 120, y: 98, w: 260 },
      { id: 'db', label: 'MongoDB', sub: 'users · chats', x: 20, y: 98, w: 86, kind: 'store' },
      { id: 'gemini', label: 'Gemini API', sub: 'text', x: 20, y: 196, w: 110, kind: 'external' },
      { id: 'ik', label: 'ImageKit', sub: 'images', x: 145, y: 196, w: 110, kind: 'external' },
      { id: 'stripe', label: 'Stripe', sub: 'credits', x: 270, y: 196, w: 110, kind: 'external' },
    ],
    edges: [
      { from: 'user', to: 'client' },
      { from: 'client', to: 'api' },
      { from: 'api', to: 'db' },
      { from: 'api', to: 'gemini' },
      { from: 'api', to: 'ik' },
      { from: 'api', to: 'stripe' },
    ],
  },
};
