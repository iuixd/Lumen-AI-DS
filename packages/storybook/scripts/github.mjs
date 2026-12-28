/**
 * A line that GitHub Actions shows as an error on the pull request page. Its
 * logs need a sign-in; these errors do not. It shows at most 10 per step.
 */
export function githubError(title, message) {
  const text = message.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
  return `::error title=${title}::${text}`;
}
