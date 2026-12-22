// Enforces the package dependency rule in docs/high-level-design.md section 5.
// Run with `pnpm check:boundaries`. It fails the build (exit 1) on any violation.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

// Who each package may depend on inside the workspace. Anything else is a violation.
const allowed = {
  shared: [],
  core: [],
  identity: ["shared", "core"],
  coaching: ["shared", "identity", "core"],
  // Photos on notes, comments and injuries (D-116, D-117). Domain packages may use it; it uses none of them.
  media: ["shared", "core"],
  // Injuries (D-116). Uses media for photos, and knows nothing of training or coaching.
  wellbeing: ["shared", "identity", "media", "core"],
  training: ["shared", "identity", "coaching", "media", "core"],
  messaging: ["shared", "identity", "coaching", "media", "core"],
  "race-day": ["shared", "identity", "coaching", "core"],
  garmin: ["shared", "identity", "training", "core"],
  // The adapter. It may depend on domain packages (to implement their ports), never the reverse.
  firebase: ["shared", "identity", "coaching", "training", "garmin", "race-day", "messaging", "media", "wellbeing"],
};

// The Storybook folder for each package's stories (.claude/rules/shared-components-have-stories.md).
const displayName = {
  core: "Core",
  shared: "Shared",
  firebase: "Firebase",
  identity: "Identity",
  coaching: "Coaching",
  training: "Training",
  messaging: "Messaging",
  media: "Media",
  wellbeing: "Wellbeing",
  garmin: "Garmin",
  "race-day": "Race Day",
};

// These never import the Firebase SDK, the Firebase adapter, or Next.js.
const pure = ["shared", "identity", "coaching", "training", "messaging", "media", "wellbeing", "garmin", "race-day"];
const forbiddenImports = /(^|\/)(firebase|@firebase\/[^"']*|next|next\/[^"']*|@milesstill\/firebase)(\/[^"']*)?$/;

const problems = [];
const packagesDir = join(root, "packages");

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "node_modules" ? [] : filesUnder(full);
    return /\.(ts|tsx|mts)$/.test(name) ? [full] : [];
  });
}

for (const name of readdirSync(packagesDir)) {
  const dir = join(packagesDir, name);
  const manifest = join(dir, "package.json");
  if (!existsSync(manifest)) continue;

  const pkg = JSON.parse(readFileSync(manifest, "utf8"));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies })
    .filter((d) => d.startsWith("@milesstill/"))
    .map((d) => d.slice("@milesstill/".length));

  if (!(name in allowed)) {
    problems.push(`packages/${name}: not listed in scripts/check-boundaries.mjs. Add it with its allowed dependencies.`);
    continue;
  }
  for (const dep of deps) {
    if (!allowed[name].includes(dep)) problems.push(`packages/${name} depends on @milesstill/${dep}, which it may not.`);
  }

  const srcDir = join(dir, "src");
  if (!existsSync(srcDir)) continue;

  // Every component folder (src/components/<Name>/<Name>.tsx) has a story beside it.
  for (const file of filesUnder(srcDir)) {
    const match = /\/components\/([^/]+)\/\1\.tsx$/.exec(file);
    if (match && !existsSync(file.replace(/\.tsx$/, ".stories.tsx"))) {
      problems.push(`${relative(root, file)} has no ${match[1]}.stories.tsx beside it. Shared components need a story.`);
    }
  }

  for (const file of filesUnder(srcDir)) {
    const text = readFileSync(file, "utf8");
    const where = relative(root, file);

    if (pure.includes(name)) {
      for (const match of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g)) {
        if (forbiddenImports.test(match[1])) problems.push(`${where} imports "${match[1]}". Domain packages must not use Firebase or Next.js.`);
      }
    }

    // A story's title starts with its package's display name (the rule in .claude/rules/shared-components-have-stories.md).
    if (/\.stories\.tsx$/.test(file)) {
      const title = /title:\s*"([^"]+)"/.exec(text)?.[1];
      const expected = displayName[name];
      if (title && expected && title.split("/")[0] !== expected) {
        problems.push(`${where} has the story title "${title}". It must start with "${expected}/".`);
      }
    }

    // A view file sits at src/views/<Name>/<Name>View.tsx (repo rule: use-the-react-view-component-pattern).
    // Components and hooks may sit in subfolders of a view folder; only the top-level .tsx must be the view.
    const inViews = where.split("/src/views/")[1];
    if (inViews && /\.tsx$/.test(inViews) && !/\.(test|stories)\.tsx$/.test(inViews)) {
      const parts = inViews.split("/");
      if (parts.length === 2 && parts[1] !== `${parts[0]}View.tsx`) {
        problems.push(`${where} is a view file but is not named ${parts[0]}View.tsx.`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error("Package boundary violations:\n" + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}
console.log(`Package boundaries OK (${readdirSync(packagesDir).length} packages).`);
