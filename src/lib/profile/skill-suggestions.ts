/**
 * Entry-level skills employers commonly list for each role family, most in-demand first.
 * Matched against the user's preferred roles; general picks are used when nothing matches.
 */
const TRACKS: { match: RegExp; skills: string[] }[] = [
  {
    match: /front.?end|react|angular|vue|ui developer|web developer/i,
    skills: ["TypeScript", "React", "Next.js", "Tailwind CSS", "JavaScript", "HTML & CSS", "Redux Toolkit", "Jest", "Vite", "REST APIs"],
  },
  {
    match: /back.?end|api|server|java developer|python developer|node/i,
    skills: ["Python", "Node.js", "Java", "Spring Boot", "FastAPI", "SQL", "PostgreSQL", "REST APIs", "Docker", "Redis"],
  },
  {
    match: /full.?stack|software (engineer|developer)|sde|programmer|developer/i,
    skills: ["JavaScript", "TypeScript", "React", "Node.js", "Python", "SQL", "Git", "REST APIs", "Docker", "Data Structures & Algorithms"],
  },
  {
    match: /data (analyst|analytics)|business analyst|bi |power bi|tableau/i,
    skills: ["SQL", "Excel", "Power BI", "Python", "Pandas", "Tableau", "Statistics", "Data Visualization", "Looker Studio"],
  },
  {
    match: /data scien|machine learning|\bml\b|\bai\b|deep learning|nlp|llm/i,
    skills: ["Python", "Pandas", "NumPy", "Scikit-learn", "PyTorch", "SQL", "LLMs & Prompt Engineering", "TensorFlow", "Jupyter", "Hugging Face"],
  },
  {
    match: /data engineer|etl|big data/i,
    skills: ["SQL", "Python", "Apache Spark", "Airflow", "dbt", "Kafka", "Snowflake", "AWS"],
  },
  {
    match: /android|ios|mobile|flutter|react native/i,
    skills: ["Kotlin", "Jetpack Compose", "Swift", "SwiftUI", "Flutter", "Dart", "React Native", "Firebase"],
  },
  {
    match: /devops|cloud|sre|site reliability|platform|infrastructure/i,
    skills: ["Linux", "Docker", "Kubernetes", "AWS", "Terraform", "GitHub Actions", "CI/CD", "Bash", "Prometheus"],
  },
  {
    match: /\bqa\b|test|quality|sdet|automation/i,
    skills: ["Selenium", "Playwright", "Cypress", "Postman", "API Testing", "Java", "Python", "Jira"],
  },
  {
    match: /cyber|security|soc|pentest/i,
    skills: ["Networking", "Linux", "SIEM", "Wireshark", "OWASP Top 10", "Python", "Burp Suite"],
  },
  {
    match: /design|ux|ui\b|product designer/i,
    skills: ["Figma", "User Research", "Wireframing", "Prototyping", "Design Systems", "Usability Testing", "Accessibility (WCAG)", "Framer"],
  },
  {
    match: /product manager|product owner|project manager|scrum/i,
    skills: ["Product Roadmapping", "Agile & Scrum", "Jira", "SQL", "User Stories", "A/B Testing", "Mixpanel"],
  },
  {
    match: /market|seo|content|social media|growth/i,
    skills: ["SEO", "Google Analytics", "Content Writing", "Social Media Marketing", "Google Ads", "Canva", "HubSpot"],
  },
];

const GENERAL = ["Python", "SQL", "JavaScript", "Git", "Excel", "Java", "Data Structures & Algorithms", "Generative AI Tools"];

/** Up to `limit` suggestions for the preferred roles, skipping anything the user already listed. */
export function suggestSkills(roles: string[], existing: string[], limit = 10): { skills: string[]; tailored: boolean } {
  const have = new Set(existing.map((s) => s.trim().toLowerCase()));
  const tracks = TRACKS.filter((t) => roles.some((r) => t.match.test(r)));
  // Interleave tracks so a user targeting two role families sees the top skills of both.
  const lists = tracks.length ? tracks.map((t) => t.skills) : [GENERAL];
  const picked: string[] = [];
  for (let i = 0; picked.length < limit && lists.some((l) => i < l.length); i++) {
    for (const l of lists) {
      const s = l[i];
      if (s && !have.has(s.toLowerCase()) && !picked.includes(s) && picked.length < limit) picked.push(s);
    }
  }
  return { skills: picked, tailored: tracks.length > 0 };
}
