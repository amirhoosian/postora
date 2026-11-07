/**
 * Postora Development Prerequisites Checker
 * Optional development tooling supporting Deno 2 and Node.js.
 * Run with: deno run --allow-run --allow-read scripts/dev-prereqs.ts
 */

interface ToolCheck {
  name: string;
  command: string;
  args: string[];
}

const TOOLS: ToolCheck[] = [
  { name: 'Node.js', command: 'node', args: ['--version'] },
  { name: 'pnpm', command: 'pnpm', args: ['--version'] },
  { name: 'Docker', command: 'docker', args: ['--version'] },
  { name: 'Deno', command: 'deno', args: ['--version'] },
];

async function checkPrerequisites(): Promise<void> {
  console.info('=== Postora Environment Prerequisites Check ===\n');

  for (const tool of TOOLS) {
    try {
      if (typeof Deno !== 'undefined') {
        const cmd = new Deno.Command(tool.command, {
          args: tool.args,
          stdout: 'piped',
          stderr: 'piped',
        });
        const { stdout } = await cmd.output();
        const output = new TextDecoder().decode(stdout).trim().split('\n')[0];
        console.info(`✓ ${tool.name}: ${output}`);
      } else {
        console.info(`✓ ${tool.name} check configured`);
      }
    } catch {
      console.warn(`✗ ${tool.name}: Not detected or failed execution`);
    }
  }

  console.info('\nPrerequisites verification complete.');
}

void checkPrerequisites();
