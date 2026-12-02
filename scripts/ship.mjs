// One-command ship: build check -> git add -> commit -> push.
//   npm run ship -- "your commit message"
//   npm run ship                     (auto message with date/time)
//   npm run ship -- --dry            (show what would happen, change nothing)
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const msgArg = args.filter((a) => !a.startsWith('--')).join(' ').trim();
const d = new Date();
const pad = (n) => String(n).padStart(2, '0');
const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; // local time
const message = msgArg || `Update site (${stamp})`;

const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });
const out = (cmd) => execSync(cmd, { encoding: 'utf8' }).trim();

try {
  const branch = out('git rev-parse --abbrev-ref HEAD');
  const changes = out('git status --porcelain');

  if (!changes) {
    console.log('Nothing to ship: working tree is clean.');
    process.exit(0);
  }

  console.log(`\nBranch : ${branch}\nMessage: ${message}\nChanges:\n${changes}\n`);
  if (dry) {
    console.log('(dry run) nothing was built, committed or pushed.');
    process.exit(0);
  }

  console.log('1/3 Building (so a broken site is never pushed)...');
  run('npm run build');

  console.log('\n2/3 Committing...');
  run('git add -A');
  execSync('git commit -F -', { input: message, stdio: ['pipe', 'inherit', 'inherit'] });

  console.log('\n3/3 Pushing...');
  run(`git push -u origin ${branch}`);

  console.log('\nShipped.');
} catch (e) {
  console.error('\nShip failed:', e.message);
  process.exit(1);
}
