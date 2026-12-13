// Personal and professional information. Rendered by the HQ panels and the classic view.
// Anything wrapped in ph() is a placeholder: the UI tags it so it is easy to find and replace.
import { ph } from "./placeholder.js";

export const profile = {
  name: "crisplettuce",
  handle: "crisplettuce",
  role: "Software & Applied AI Engineer",
  location: "Mumbai, India",
  email: "swapnil.ranadive101@gmail.com",
  // shown beside every resume link until the new copy is up
  resumeNote: "Last updated in December. A fresh copy is on its way to the Records Office.",
  resumeUrl:
    "https://drive.google.com/file/d/1PYeu5RQ7j1iIo1yBSMnffvjR8B-DtpG-/view?usp=sharing",
  links: [
    { label: "GitHub", url: "https://github.com/grilled-swampert" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/swapnil-ranadive-crispy/" },
    { label: "Previous portfolio", url: "https://portfolio-crisplettuce.vercel.app" },
  ],
  pitch:
    "I build AI systems that hold up outside the demo: retrieval backends, data pipelines, and the CI/CD that ships them.",
  about: [
    "I'm an engineer in Mumbai who likes the unglamorous half of AI: getting the data in, keeping it fast, and making sure it still works on Monday.",
    "Most recently, as an AI/ML engineer at CollegeStreet.tech, I built a Graph RAG system for annual-report analysis and a volatility screening pipeline. Before that I automated CI/CD, security scanning and monitoring for OpenShift services at CitiusCloud, and wrote a Blender add-on at IIT Bombay.",
    "This city is how I keep track of it all: every building is a piece of work, and the city grows as I do.",
  ],
  interests: ["Engineering", "Intelligence", "Finance", "Research"],

  experience: [
    {
      org: "CollegeStreet.tech",
      role: "AI/ML Engineer",
      start: "Jan 2026",
      end: "May 2026",
      highlight: "Data ingestion: 7h → under 1h",
      bullets: [
        "Built a Graph RAG system for annual report analysis with Neo4j, Groq-based entity extraction and a hybrid retrieval pipeline, served via FastAPI and React.",
        "Cut its ingestion from 7 hours to under 1 by batching LLM calls across chunks, running them concurrently, and batching Neo4j Cypher writes.",
        "Built a Python volatility screening pipeline using time-series methods, with RESTful data ingestion and a Next.js frontend to monitor high-volatility regimes.",
        "Wrote quantitative screeners for divergence, volatility and OBV, hype detectors, and a custom TradingView script.",
      ],
    },
    {
      org: "CitiusCloud Services LLP",
      role: "Software Development Engineer",
      start: "May 2025",
      end: "Nov 2025",
      highlight: "Manual regression effort: −80%",
      bullets: [
        "Automated CI/CD pipelines on OpenShift with Postman, k6 and Cypress, cutting manual testing by 80%, and sped up deployments with pipeline caching, continuous testing and Git-based workflows.",
        "Pulled business logic out of legacy backend components into microservices that deploy independently.",
        "Brought in DevSecOps and SRE practice: HashiCorp Vault for secrets, Trivy and SonarQube for vulnerability scanning, Prometheus and Grafana for monitoring and alerting.",
      ],
    },
    {
      org: "FOSSEE, IIT Bombay",
      role: "Software Development Fellow",
      start: "Mar 2024",
      end: "Jun 2024",
      highlight: null,
      bullets: [
        "Explored automating CAD polyline modelling with a Python Blender add-on that creates and edits geometry programmatically: a proof of concept for faster design workflows.",
      ],
    },
  ],

  education: {
    org: "K. J. Somaiya College of Engineering",
    degree: "Bachelor of Electronics and Computer Engineering",
    years: "2022 – 2026",
    cgpa: "9.65 / 10",
    notes: ["Honours in Data Science and Analytics, CGPA 9.00 / 10"],
  },

  achievements: [
    "Finalist, Smart India Hackathon 2024: HMM map-matching for ISRO",
    "Finalist, Pune Agri-Tech Hackathon 2025: sensor networks for precision irrigation",
    "Finalist, Mumbai Hacks 2025",
    "LeetCode: 175+ problems solved · CodeChef rating 1417",
  ],

  leadership: [
    "Club Operations and Literature Head, e-CESA (Aug 2024 – Jul 2025): organised the club's first Agritech Hackathon, which drew 250+ participants from across the country.",
    "Led a team of 4 with faculty to build a MERN course allocation system for major and minor programmes (Jul – Dec 2024).",
  ],

  skills: {
    "Languages and frameworks": ["Python", "JavaScript", "C++", "SQL", "React", "Express", "Flask", "Socket.IO"],
    "Databases and tools": ["PostgreSQL", "MongoDB", "Docker", "Kubernetes", "OpenShift", "Git", "Unix/Linux", "Postman"],
  },

  certifications: ["The Records Office is still filing these. Updating later."],

  books: ["The city library is still stocking these shelves. Updating later."],

  learning: [
    ph("What you are studying right now (course, paper or topic)"),
  ],
};
