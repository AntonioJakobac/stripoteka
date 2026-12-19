import { text } from 'node:stream/consumers';

const GIT_PUSH = /(^|[\n;&|({])\s*git(\.exe)?(\s+-\S+(\s+("[^"]*"|'[^']*'|[^\s-]\S*))?)*\s+push\b/;

const { tool_input } = JSON.parse(await text(process.stdin));

if (GIT_PUSH.test(tool_input?.command ?? '')) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext:
          'A git push ran. If this branch has a pull request, wait for CI and run /code-review on the new commits before calling it ready to merge (docs/proces.md).',
      },
    }),
  );
}
