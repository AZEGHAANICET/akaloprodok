// Edit this file to make the site yours.
export const SITE = {
  name: 'AKALOPRODOK',
  fullName: 'AZEGHA KAMWOUA ANICET LOIC',
  role: 'AI & Data Engineer',
  tagline: 'I build AI agents and data platforms — and I’m learning robotics in public to give them a body.',
  description:
    'AI & Data Engineer — notes on AI agents, transformers, data architecture, data pipelines, and a public robotics learning log.',
  email: 'loicanicetazegha@gmail.com',
  github: 'https://github.com/AZEGHAANICET',
  linkedin: 'https://www.linkedin.com/',
  scholar: 'https://scholar.google.com/',
  location: 'Earth, 1 g',
};

export const RESEARCH = [
  {
    id: '01',
    title: 'AI Agents',
    body: 'Tool-using, planning and multi-agent systems built on LLMs — with memory, evals and guardrails that hold up in production.',
    tags: ['tool use', 'planning', 'multi-agent'],
  },
  {
    id: '02',
    title: 'Transformers',
    body: 'Attention architectures from the inside: pre-training, fine-tuning, inference optimization and multimodal models.',
    tags: ['attention', 'fine-tuning', 'LLM'],
  },
  {
    id: '03',
    title: 'Data Architecture',
    body: 'Lakehouse design, data modeling and governance — the foundations that make AI systems trustworthy and scalable.',
    tags: ['lakehouse', 'modeling', 'governance'],
  },
  {
    id: '04',
    title: 'Data Pipelines',
    body: 'Batch & streaming ETL/ELT, orchestration and data quality — moving data reliably from source to model.',
    tags: ['streaming', 'ETL', 'orchestration'],
  },
  {
    id: '05',
    title: 'Embodied AI',
    body: 'My current learning track: kinematics, perception, robot learning and VLA models — documented here step by step.',
    tags: ['learning', 'robotics', 'VLA'],
  },
];

export const PROJECTS = [
  {
    name: 'agent-orchestrator',
    status: 'ACTIVE',
    body: 'Multi-agent framework where specialized LLM agents plan, call tools and review each other.',
    stack: ['Python', 'LLM APIs', 'MCP'],
    href: '#',
  },
  {
    name: 'realtime-lakehouse',
    status: 'R&D',
    body: 'Streaming pipeline feeding a lakehouse — from raw events to features ready for training.',
    stack: ['Spark', 'Kafka', 'Delta Lake'],
    href: '#',
  },
  {
    name: 'embodied-sandbox',
    status: 'LEARNING',
    body: '3D robotics playground — the arm on the home page is its first brick (analytic IK in WebGL).',
    stack: ['TypeScript', 'Three.js', 'ROS 2'],
    href: '#',
  },
];

export const STACK = [
  'Python', 'PyTorch', 'Hugging Face', 'LangGraph', 'Spark', 'Kafka',
  'Databricks', 'Airflow', 'SQL', 'Docker', 'ROS 2', 'Three.js',
];
