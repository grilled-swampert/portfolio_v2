// All site copy and data lives here. Components only render it.

export const person = {
  name: "Swapnil Ranadive",
  short: "Swap",
  handle: "crisplettuce",
  email: "swapnil.ranadive101@gmail.com",
  location: "Mumbai, India",
  resumeUrl:
    "https://drive.google.com/file/d/1PYeu5RQ7j1iIo1yBSMnffvjR8B-DtpG-/view?usp=sharing",
  links: {
    github: "https://github.com/grilled-swampert",
    linkedin: "https://www.linkedin.com/in/swapnil-ranadive-crispy/",
  },
};

// Draft — Swap to edit.
export const pitch =
  "I build AI systems that hold up outside the demo: retrieval backends, data pipelines, and the CI/CD that ships them.";

// Draft — Swap to edit.
export const about = [
  "I'm an engineer in Mumbai who likes the unglamorous half of AI: getting the data in, keeping it fast, and making sure it still works on Monday.",
  "Most recently I built a GraphRAG backend on Neo4j and cut its ingestion from seven hours to under one. Before that I automated release testing and observability for OpenShift services, and wrote a Blender add-on at IIT Bombay.",
  "This site is a small shared garden. Everyone who visits tends the same patch.",
];

export const work = [
  {
    id: "collegestreet",
    start: "Jan 2026",
    end: "May 2026",
    org: "CollegeStreet Tech",
    role: "Applied AI Engineering Intern",
    highlight: { value: "7h → <1h", label: "data ingestion time" },
    bullets: [
      "Built a GraphRAG backend in FastAPI on Neo4j and the Groq API, combining vector and BM25 search, with custom report generation in Node.js.",
      "Cut ingestion from 7 hours to under 1 by batching LLM calls across chunks, running them concurrently, and batching Neo4j Cypher writes.",
      "Wrote quantitative screeners for divergence, volatility and OBV, hype detectors, and a custom TradingView script.",
    ],
  },
  {
    id: "citiuscloud",
    start: "May 2025",
    // CONFIRM: the old site said "December 2026", which overlaps the internship above.
    end: "Dec 2026",
    org: "CitiusCloud Services LLP",
    role: "Software Development Engineer",
    highlight: { value: "−80%", label: "manual regression effort" },
    bullets: [
      "Automated OpenShift CI/CD with Postman, k6 and Cypress, cutting manual regression effort by 80% and standardising release gates.",
      "Pulled business logic out of legacy backend components into microservices that deploy independently.",
      "Added Trivy, SonarQube, Prometheus and Grafana so vulnerabilities surface earlier and incidents are found and fixed faster.",
    ],
  },
  {
    id: "fossee",
    start: "Mar 2024",
    end: "Jun 2024",
    org: "FOSSEE, IIT Bombay",
    role: "Software Development Fellow",
    highlight: null,
    bullets: [
      "Wrote a Python Blender add-on that generates and edits CAD polylines programmatically.",
    ],
  },
];

export const education = {
  org: "K. J. Somaiya College of Engineering",
  degree: "B.Tech, Electronics and Computer Engineering",
  years: "2022 – 2026",
  cgpa: "9.61 / 10",
  notes: [
    "Honours in Data Science and Analytics, CGPA 9.00 / 10",
    "Finalist at Mumbai Hacks 2025, Pune AgriTech Hackathon 2024 and Smart India Hackathon 2024",
    "Operations member and literature head at E-CESA, the ECE student body",
  ],
};

const gh = (repo) => `https://github.com/grilled-swampert/${repo}`;

export const projects = [
  {
    slug: "credence",
    name: "Credence",
    summary:
      "Fact-checking platform that verifies a claim with multi-agent reasoning and semantic retrieval, then shows the evidence behind its verdict.",
    context: "Mumbai Hacks 2025 finalist",
    stack: ["FastAPI", "LangChain", "Groq", "React", "ELK"],
    githubUrl: gh("MainMumbaiHacks"),
    liveUrl: null,
    featured: true,
  },
  {
    slug: "crypto-data-pipeline",
    name: "Crypto data pipeline",
    summary:
      "Airflow and Spark pipeline that pulls market data from several crypto APIs, transforms it and loads it into PostgreSQL, all in Docker.",
    stack: ["Airflow", "Spark", "PostgreSQL", "Docker", "Python"],
    githubUrl: gh("crypto-data-pipeline"),
    liveUrl: null,
    featured: true,
  },
  {
    slug: "rag-qa-bot",
    name: "RAG QA bot",
    summary:
      "Question-answering bot that retrieves context from a document store with vector search and grounds the LLM's answer in it.",
    stack: ["Python", "RAG", "Vector search", "LLM"],
    githubUrl: gh("rag-automation-qa-bot"),
    liveUrl: null,
    featured: true,
  },
  {
    slug: "slate-board",
    name: "Slate Board",
    summary:
      "Real-time collaborative whiteboard: open a room, share it, and draw together.",
    stack: ["TypeScript", "Socket.IO", "Tailwind"],
    githubUrl: gh("slate-board"),
    liveUrl: "https://slate-board-sigma.vercel.app",
    featured: true,
  },
  {
    slug: "ecommerce-microservices",
    name: "E-commerce microservices",
    summary:
      "E-commerce backend split into services on Kubernetes, monitored with Prometheus and Grafana dashboards.",
    stack: ["Kubernetes", "Docker", "Prometheus", "Grafana", "JavaScript"],
    githubUrl: gh("ecommerce-microservices"),
    liveUrl: null,
  },
  {
    slug: "mcp-contest-reminder",
    name: "Contest reminder MCP server",
    summary:
      "Collects upcoming Codeforces, LeetCode and CodeChef contests, stores them in SQLite and syncs them to Google Calendar with reminders.",
    stack: ["Python", "MCP", "Google Calendar API", "SQLite"],
    githubUrl: gh("mcp-coding-test-reminder"),
    liveUrl: null,
  },
  {
    slug: "honors-minors",
    name: "Honours and minors enrolment",
    summary:
      "MERN app that runs student enrolment for honours and minor programmes, with role-based admin tools.",
    stack: ["MongoDB", "Express", "React", "Node.js"],
    githubUrl: gh("honors-minors-application"),
    liveUrl: "https://honors-minors-application.vercel.app",
  },
  {
    slug: "tableau-weather",
    name: "Weather data story",
    summary: "Tableau story that walks through patterns and trends in a weather dataset.",
    stack: ["Tableau", "Data visualisation"],
    githubUrl: gh("data-science-tableau-story"),
    liveUrl: null,
  },
  {
    slug: "polyline-blender",
    name: "Polyline Blender add-on",
    summary: "Blender add-on for generating and editing polylines in the 3D viewport.",
    stack: ["Python", "Blender"],
    githubUrl: gh("polyline-blender-addon"),
    liveUrl: null,
  },
  {
    slug: "reverse-proxy",
    name: "Reverse proxy",
    summary:
      "Reverse proxy written from scratch in C++, forwarding requests and spreading load across backends.",
    stack: ["C++", "Networking"],
    githubUrl: null, // private repository
    liveUrl: null,
  },
  {
    slug: "memory-card-game",
    name: "Memory card game",
    summary: "Small browser matching game in plain JavaScript.",
    stack: ["JavaScript", "HTML", "CSS"],
    githubUrl: gh("Memory-Card-Game"),
    liveUrl: "https://memory-card-game-p5td.vercel.app/",
  },
];
