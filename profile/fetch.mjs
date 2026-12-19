import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = resolve(__dirname, "config.json");
const DATA_PATH = resolve(__dirname, "data", "github.json");

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

const USER_STATS_QUERY = `
  query UserProfileStats($login: String!, $after: String) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          primaryLanguage {
            name
            color
          }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      currentStreak: { length: 0, startDate: null, endDate: null },
      longestStreak: { length: 0, startDate: null, endDate: null },
    };
  }

  let longestLen = 0;
  let longestStart = null;
  let longestEnd = null;
  let runLen = 0;
  let runStart = null;

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen >= longestLen) {
        longestLen = runLen;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  // Current streak: check backwards from the latest day (allowing today if count == 0 yet)
  let currentLen = 0;
  let currentEnd = null;
  let currentStart = null;

  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (currentEnd === null) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    currentLen += 1;
    idx -= 1;
  }

  return {
    currentStreak: {
      length: currentLen,
      startDate: currentStart,
      endDate: currentEnd,
    },
    longestStreak: {
      length: longestLen,
      startDate: longestStart,
      endDate: longestEnd,
    },
  };
}

function buildSampleData(username) {
  const weeks = [];
  const baseDate = new Date("2025-12-21T00:00:00Z");
  const pattern = [0, 1, 2, 0, 3, 2, 1, 4, 2, 3, 1, 0, 2, 4, 3, 1];
  let totalContributions = 0;

  for (let w = 0; w < 52; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const current = new Date(baseDate);
      current.setUTCDate(baseDate.getUTCDate() + w * 7 + d);
      const dateStr = current.toISOString().slice(0, 10);

      let count = 0;
      // Inject a clean sample streak window in weeks 28-31
      if (w >= 28 && w <= 30) {
        count = 2 + ((w + d) % 4);
      } else {
        const val = pattern[(w * 7 + d) % pattern.length];
        count = val === 0 ? 0 : val;
      }

      totalContributions += count;
      const level =
        count === 0
          ? "NONE"
          : count === 1
            ? "FIRST_QUARTILE"
            : count === 2
              ? "SECOND_QUARTILE"
              : count === 3
                ? "THIRD_QUARTILE"
                : "FOURTH_QUARTILE";
      days.push({ date: dateStr, contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays: days });
  }

  const flatDays = weeks.flatMap((w) => w.contributionDays);
  const streaks = computeStreaks(flatDays);

  return {
    username,
    isSample: true,
    fetchedAt: new Date().toISOString(),
    note: "Sample placeholder data — set GITHUB_TOKEN to fetch live GitHub GraphQL statistics.",
    stats: {
      commits: 420,
      pullRequests: 24,
      issues: 14,
      stars: 12,
      publicRepos: 18,
      followers: 10,
    },
    languages: [
      { name: "TypeScript", size: 42000, percentage: 42, color: "#3178C6" },
      { name: "JavaScript", size: 32000, percentage: 32, color: "#F7DF1E" },
      { name: "CSS", size: 12000, percentage: 12, color: "#06B6D4" },
      { name: "HTML", size: 9000, percentage: 9, color: "#E34F26" },
      { name: "Other", size: 5000, percentage: 5, color: "#9A0B10" },
    ],
    calendar: {
      totalContributions,
      weeks,
      ...streaks,
    },
  };
}

async function fetchGitHubGraphQL(token, login, after = null) {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${login}-profile-readme`,
    },
    body: JSON.stringify({
      query: USER_STATS_QUERY,
      variables: { login, after },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL responded with HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((e) => e.message).join("; "));
  }
  return payload.data?.user;
}

async function main() {
  const config = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  const username = config.profile.username;
  const token = process.env.GITHUB_TOKEN?.trim() || "";

  mkdirSync(dirname(DATA_PATH), { recursive: true });

  if (!token) {
    console.log(
      "GITHUB_TOKEN is not set. Skipping live GitHub GraphQL request and writing clearly marked sample data."
    );
    if (existsSync(DATA_PATH)) {
      const existing = JSON.parse(readFileSync(DATA_PATH, "utf8"));
      if (existing && existing.isSample === false) {
        console.log("Preserving existing live profile/data/github.json.");
        return;
      }
    }
    const sample = buildSampleData(username);
    writeFileSync(DATA_PATH, `${JSON.stringify(sample, null, 2)}\n`, "utf8");
    console.log(`Saved sample data to ${DATA_PATH}`);
    return;
  }

  try {
    let after = null;
    let firstPageUser = null;
    const allRepos = [];

    do {
      const user = await fetchGitHubGraphQL(token, username, after);
      if (!user) {
        throw new Error(`GitHub user "${username}" not found.`);
      }
      if (!firstPageUser) {
        firstPageUser = user;
      }
      allRepos.push(...(user.repositories?.nodes || []));
      after = user.repositories?.pageInfo?.hasNextPage
        ? user.repositories.pageInfo.endCursor
        : null;
    } while (after);

    const langTotals = new Map();
    let totalStars = 0;

    for (const repo of allRepos) {
      totalStars += repo.stargazerCount || 0;
      for (const edge of repo.languages?.edges || []) {
        const name = edge.node?.name;
        if (!name) continue;
        const current = langTotals.get(name) || {
          name,
          size: 0,
          color: edge.node.color || "#E1141A",
        };
        current.size += edge.size || 0;
        langTotals.set(name, current);
      }
    }

    const totalLangBytes = Array.from(langTotals.values()).reduce(
      (sum, item) => sum + item.size,
      0
    );
    const sortedLangs = Array.from(langTotals.values()).sort(
      (a, b) => b.size - a.size
    );

    const topRaw = sortedLangs.slice(0, 4);
    const otherSize = sortedLangs
      .slice(4)
      .reduce((sum, item) => sum + item.size, 0);
    const buckets =
      otherSize > 0
        ? [
            ...topRaw,
            { name: "Other", size: otherSize, color: "#9A0B10" },
          ]
        : topRaw;

    const totalBucketBytes = buckets.reduce((sum, b) => sum + b.size, 0);
    const topLangs = buckets.map((b) => {
      const exact = totalBucketBytes > 0 ? (b.size / totalBucketBytes) * 100 : 0;
      return {
        name: b.name,
        size: b.size,
        percentage: Math.floor(exact),
        remainder: exact - Math.floor(exact),
        color: b.color,
      };
    });

    let remaining = 100 - topLangs.reduce((sum, l) => sum + l.percentage, 0);
    if (totalBucketBytes > 0 && remaining > 0) {
      const byRemainder = [...topLangs].sort((a, b) => b.remainder - a.remainder);
      for (let i = 0; i < remaining; i += 1) {
        byRemainder[i % byRemainder.length].percentage += 1;
      }
    }
    for (const lang of topLangs) {
      delete lang.remainder;
    }

    const contrib = firstPageUser.contributionsCollection;
    const weeks = contrib?.contributionCalendar?.weeks || [];
    const flatDays = weeks.flatMap((w) => w.contributionDays || []);
    const streaks = computeStreaks(flatDays);

    const output = {
      username,
      isSample: false,
      fetchedAt: new Date().toISOString(),
      stats: {
        commits:
          (contrib?.totalCommitContributions || 0) +
          (contrib?.restrictedContributionsCount || 0),
        pullRequests: contrib?.totalPullRequestContributions || 0,
        issues: contrib?.totalIssueContributions || 0,
        stars: totalStars,
        publicRepos: firstPageUser.repositories?.totalCount || allRepos.length,
        followers: firstPageUser.followers?.totalCount || 0,
      },
      languages: topLangs,
      calendar: {
        totalContributions: contrib?.contributionCalendar?.totalContributions || 0,
        weeks,
        ...streaks,
      },
    };

    writeFileSync(DATA_PATH, `${JSON.stringify(output, null, 2)}\n`, "utf8");
    console.log(`Fetched live GitHub data for ${username} -> ${DATA_PATH}`);
  } catch (error) {
    console.warn(
      `Failed to fetch live GitHub GraphQL data (${error.message}). Falling back to clearly marked sample data.`
    );
    const sample = buildSampleData(username);
    writeFileSync(DATA_PATH, `${JSON.stringify(sample, null, 2)}\n`, "utf8");
  }
}

main();
