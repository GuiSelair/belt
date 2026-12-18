import { analyzeCommits as analyzeNormalizedCommits } from '@semantic-release/commit-analyzer';
import { generateNotes as generateNormalizedNotes } from '@semantic-release/release-notes-generator';

const COMMIT_TYPES =
  'feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert';

// `type[TICKET]` and `type[TICKET][scope]` are the project convention.
// conventional-changelog only parses `type(scope)`.
const TICKET_HEADER = new RegExp(
  `^(${COMMIT_TYPES})(?:\\[([^\\]]+)\\])?(?:\\[([^\\]]+)\\])?(!)?: (.+)$`,
);

export function normalizeCommitMessage(message) {
  const newline = message.indexOf('\n');
  const header = newline === -1 ? message : message.slice(0, newline);
  const body = newline === -1 ? '' : message.slice(newline);

  return `${normalizeCommitHeader(header)}${body}`;
}

function normalizeCommitHeader(header) {
  const match = TICKET_HEADER.exec(header);

  if (!match) {
    return header;
  }

  const [, type, ticketOrScope, scope, breaking, subject] = match;
  const scopeParts = [ticketOrScope, scope].filter(Boolean);
  const scopeText = scopeParts.length > 0 ? `(${scopeParts.join('/')})` : '';
  const bang = breaking ?? '';

  return `${type}${scopeText}${bang}: ${subject}`;
}

function withNormalizedCommits(context) {
  return {
    ...context,
    commits: context.commits.map((commit) => ({
      ...commit,
      message: normalizeCommitMessage(commit.message),
    })),
  };
}

export async function analyzeCommits(pluginConfig, context) {
  return analyzeNormalizedCommits(pluginConfig, withNormalizedCommits(context));
}

export async function generateNotes(pluginConfig, context) {
  return generateNormalizedNotes(pluginConfig, withNormalizedCommits(context));
}
