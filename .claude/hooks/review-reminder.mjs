import { text } from 'node:stream/consumers';

const GIT_PUSH = /(^|[\n;&|({])\s*git(\.exe)?(\s+-\S+(\s+("[^"]*"|'[^']*'|[^\s-]\S*))?)*\s+push\b/;

const { tool_input } = JSON.parse(await text(process.stdin));

if (GIT_PUSH.test(tool_input?.command ?? '')) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext:
          'A git push ran. CI runs only on a branch with a pull request, so open a draft if there is none, and wait for CI before calling it ready to merge. /code-review: once for the whole pull request when the code is done, then only for new commits that are more than a small fix, and never for documents alone (docs/proces.md).',
      },
    }),
  );
}
