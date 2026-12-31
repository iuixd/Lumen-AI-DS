import { execFileSync } from "node:child_process";
import path from "node:path";

const ID = "virtual:agent-reading";

/**
 * Measures the "agent-reading" KPI once, when Storybook starts or is built, for
 * the "Maturity and conformance" page. When that fails, for example without Git,
 * the page says so and shows the last weekly record.
 */
export const agentReading = () => ({
  name: "lumen-agent-reading",
  resolveId: (id: string) => (id === ID ? `\0${ID}` : undefined),
  load(id: string) {
    if (id !== `\0${ID}`) return undefined;
    try {
      // A process of its own: Storybook compiles this file to CommonJS.
      const script = path.resolve(process.cwd(), "../../scripts/agent-reading.mjs");
      const json = execFileSync(process.execPath, [script], {
        encoding: "utf8",
        maxBuffer: 1e7,
        stdio: ["ignore", "pipe", "pipe"]
      });
      return `export default ${json}`;
    } catch (error) {
      const { stderr, message } = error as Error & { stderr?: string };
      const problem = (stderr || message).trim().split("\n")[0];
      console.warn(`The agent-reading KPI could not be measured: ${problem}`);
      return `export default ${JSON.stringify({ problem })}`;
    }
  }
});
