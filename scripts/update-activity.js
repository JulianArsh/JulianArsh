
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

function escapeMarkdown(value = "") {
  return String(value)
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]");
}

function describeEvent(event) {
  const repo = event.repo.name;
  const url = `https://github.com/${repo}`;
  const payload = event.payload || {};

  switch (event.type) {
    case "PushEvent": {
      const count = payload.size || 1;
      const commits = payload.commits || [];
      const message = commits[0]?.message?.split("\n")[0];

      return `- 💻 Pushed ${count} commit(s) to [${repo}](${url})${message ? ` — ${escapeMarkdown(message)}` : ""}`;
    }

    case "PullRequestEvent": {
      const pr = payload.pull_request;
      const action = payload.action || "updated";
      const number = pr?.number || payload.number;
      const title = escapeMarkdown(pr?.title || "Pull request");

      return `- 🔀 ${action} pull request [#${number} ${title}](${pr?.html_url || url}) in [${repo}](${url})`;
    }

    case "IssuesEvent": {
      const issue = payload.issue;
      const action = payload.action || "updated";

      return `- 🐛 ${action} issue [#${issue?.number} ${escapeMarkdown(issue?.title || "Issue")}](${issue?.html_url || url}) in [${repo}](${url})`;
    }

    case "CreateEvent":
      return `- ✨ Created ${payload.ref_type || "resource"} **${escapeMarkdown(payload.ref || repo)}** in [${repo}](${url})`;

    case "ReleaseEvent":
      return `- 🚀 Published release **${escapeMarkdown(payload.release?.tag_name || "New release")}** in [${repo}](${url})`;

    case "ForkEvent":
      return `- 🍴 Forked [${repo}](${url})`;

    case "WatchEvent":
      return `- ⭐ Starred [${repo}](${url})`;

    default:
      return null;
  }
}

async function updateActivity() {
  const response = await fetch(
    `https://api.github.com/users/${username}/events/public?per_page=100`,
    { headers }
  );

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const events = await response.json();

  const activity = events
    .filter((event) => event.actor?.login?.toLowerCase() === username.toLowerCase())
    .map(describeEvent)
    .filter(Boolean)
    .slice(0, 8);

  const content = activity.length
    ? activity.join("\n")
    : "_No recent public activity found._";

  const readme = fs.readFileSync(readmePath, "utf8");

  const start = "<!-- ACTIVITY:START -->";
  const end = "<!-- ACTIVITY:END -->";

  if (!readme.includes(start) || !readme.includes(end)) {
    throw new Error("README activity markers were not found.");
  }

  const updatedReadme = readme.replace(
    new RegExp(`${start}[\\s\\S]*?${end}`),
    `${start}\n\n${content}\n\n${end}`
  );

  fs.writeFileSync(readmePath, updatedReadme);

  console.log(`Updated README with ${activity.length} activities.`);
}

updateActivity().catch((error) => {
  console.error(error);
  process.exit(1);
});
