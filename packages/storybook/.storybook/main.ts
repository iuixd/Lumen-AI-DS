import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";
import { agentReading } from "./agent-reading";
import { filterTags } from "./filter-tags";

const config: StorybookConfig = {
  staticDirs: ["../public"],
  stories: [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(ts|tsx)",
    "../../ui/src/**/*.stories.@(ts|tsx)",
    "../../ui/src/**/*.mdx",
    "../../patterns/src/**/*.mdx",
    "../../patterns/src/**/*.stories.@(ts|tsx)"
  ],
  experimental_indexers: (indexers = []) =>
    indexers.map((indexer) => ({
      ...indexer,
      createIndex: async (file, options) =>
        (await indexer.createIndex(file, options)).map((story) => ({
          ...story,
          tags: [...(story.tags ?? []), ...filterTags(options.makeTitle(story.title), story.name)]
        }))
    })),
  addons: [
    "@storybook/addon-essentials",
    // Essentials leaves out its own copy when this is listed. MDX does not read
    // Markdown tables without remark-gfm.
    {
      name: "@storybook/addon-docs",
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } }
    },
    "@storybook/addon-a11y",
    "@storybook/addon-themes"
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {}
  },
  viteFinal: (config) => ({ ...config, plugins: [...(config.plugins ?? []), agentReading()] }),
  docs: {
    autodocs: "tag"
  },
  typescript: {
    reactDocgen: "react-docgen-typescript"
  }
};

export default config;
