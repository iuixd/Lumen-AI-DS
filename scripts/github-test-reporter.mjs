/**
 * A reporter for `node --test` that names each failed test on the pull request
 * page. Vitest does this by itself. It prints nothing outside GitHub Actions.
 */
import { githubError } from "./github.mjs";

export default async function* githubTestReporter(events) {
  for await (const { type, data } of events) {
    if (type !== "test:fail" || !process.env.GITHUB_ACTIONS) continue;
    const error = data.details?.error;
    // A group fails only because a test in it failed, and that test is reported.
    if (error?.failureType === "subtestsFailed") continue;
    const message = error?.cause?.message ?? error?.message ?? "Failed";
    yield `${githubError("Failed test", `${data.name}\n${message}`)}\n`;
  }
}
