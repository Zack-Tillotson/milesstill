// Combine the two production builds into one folder for Firebase Hosting:
//   apps/web/out                      -> dist/hosting/        (the app, at /)
//   apps/storybook/storybook-static   -> dist/hosting/brand/  (Storybook, at /brand)
import { cpSync, existsSync, mkdirSync, rmSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const web = resolve(root, "apps/web/out");
const storybook = resolve(root, "apps/storybook/storybook-static");
const target = resolve(root, "dist/hosting");

for (const [name, dir] of [["web", web], ["storybook", storybook]]) {
  if (!existsSync(resolve(dir, "index.html"))) {
    console.error(`Missing the ${name} build at ${dir}. Run the builds first (pnpm build:hosting does).`);
    process.exit(1);
  }
}

// Storybook must have been built for /brand/. The preview page (iframe.html) carries the base path;
// the manager page (index.html) uses relative paths, so it works when served from /brand/.
const html = readFileSync(resolve(storybook, "iframe.html"), "utf-8");
if (!html.includes("/brand/assets/")) {
  console.error("The Storybook build was not made with STORYBOOK_BASE=/brand/. Asset URLs would be wrong under /brand.");
  process.exit(1);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(web, target, { recursive: true });
cpSync(storybook, resolve(target, "brand"), { recursive: true });
console.log(`Assembled ${target}`);
