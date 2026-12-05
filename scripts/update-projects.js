
const fs = require("fs");

const username = "JulianArsh";
const readmePath = "README.md";

async function updateProjects() {
  const response = await fetch(
    `https://api.github.com/users/${username}/repos?type=owner&sort=updated&per_page=100`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(process.env.GITHUB_TOKEN && {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        }),
      },
    }
  );

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const repositories = await response.json();

  const projects = repositories
    .filter((repo) => !repo.fork && !repo.private)
    .filter((repo) => repo.name !== username)
    .slice(0, 6);

  const projectMarkdown = projects.map((repo) => {
    const description = (repo.description || "No description available")
      .replace(/\r?\n/g, " ")
      .replace(/\|/g, "\\|");

    return [
      `### [${repo.name}](${repo.html_url})`,
      description,
      `**Language:** ${repo.language || "Not specified"} · **⭐ Stars:** ${repo.stargazers_count} · **Updated:** ${new Date(repo.updated_at).toISOString().slice(0, 10)}`,
      "",
    ].join("\n");
  }).join("\n");

  const readme = fs.readFileSync(readmePath, "utf8");

  const start = "<!-- PROJECTS:START -->";
  const end = "<!-- PROJECTS:END -->";

  if (!readme.includes(start) || !readme.includes(end)) {
    throw new Error("README project markers were not found.");
  }

  const updatedReadme = readme.replace(
    new RegExp(`${start}[\\s\\S]*?${end}`),
    `${start}\n\n${projectMarkdown || "_No public projects found._"}\n${end}`
  );

  fs.writeFileSync(readmePath, updatedReadme);

  console.log(`Updated README with ${projects.length} repositories.`);
}

updateProjects().catch((error) => {
  console.error(error);
  process.exit(1);
});
