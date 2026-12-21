import type { StorybookConfig } from "@storybook/react-vite";

// Stories live beside their components, in packages/core and in each domain package. This app only runs and builds them.
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../../../packages/*/src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y"],
  // The hosting build serves Storybook under /brand/, so its asset URLs need that prefix.
  // Local dev and the plain build leave STORYBOOK_BASE unset and use "/".
  viteFinal: async (viteConfig) => ({ ...viteConfig, base: process.env.STORYBOOK_BASE ?? "/" }),
};

export default config;
