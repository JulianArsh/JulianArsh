
const fs = require("fs");

const username = "JulianArsh";
const readmePath = "README.md";

const headers = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(process.env.GITHUB_TOKEN && {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  }),
};

async function githubGet(url) {
  const response = await fetch(url, { headers });

  if (!response.ok) {
    throw new Error(`GitHub API error ${response.status}: ${url}`);
  }

  return response.json();
}

async function updateTechnologies() {
  const repositories = await githubGet(
    `https://api.github.com/users/${username}/repos?type=owner&per_page=100`
  );

  const totals = {};

  for (const repo of repositories) {
    if (repo.private || repo.fork || repo.name === username) continue;

    const languages = await githubGet(repo.languages_url);

    for (const [language, bytes] of Object.entries(languages)) {
      totals[language] = (totals[language] || 0) + bytes;
    }
  }

  const sorted = Object.entries(totals)
    .sort((a, b) => b[1] - a[1]);

  const totalBytes = sorted.reduce((sum, [, bytes]) => sum + bytes, 0);

  const content = sorted.length
    ? sorted.slice(0, 10).map(([language, bytes]) => {
        const percentage = (bytes / totalBytes) * 100;
        const filled = Math.round(percentage / 5);
        const bar = "█".repeat(filled) + "░".repeat(20 - filled);

        return `- **${language}** — ${percentage.toFixed(1)}% \`${bar}\``;
      }).join("\n")
    : "_No language data found._";

  const readme = fs.readFileSync(readmePath, "utf8");

  const start = "<!-- TECH:START -->";
  const end = "<!-- TECH:END -->";

  if (!readme.includes(start) || !readme.includes(end)) {
    throw new Error("Technology markers were not found in README.");
  }

  const updated = readme.replace(
    new RegExp(`${start}[\\s\\S]*?${end}`),
    `${start}\n\n${content}\n\n${end}`
  );

  fs.writeFileSync(readmePath, updated);

  console.log(`Updated technology showcase with ${sorted.length} languages.`);
}

updateTechnologies().catch(error => {
  console.error(error);
  process.exit(1);
});
