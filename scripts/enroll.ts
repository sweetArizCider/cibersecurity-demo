/**
 * Enrollment helper: generates a bcrypt password hash and a secret ntfy topic.
 * Prints a ready-to-paste user object for src/config/users.ts plus the ntfy
 * subscription URL for the user's phone.
 *
 * Interactive:      npm run enroll
 * Non-interactive:  npm run enroll -- --username admin --password "S3cret!" --phone pixel-8
 * Machine-readable:  ... --json
 */
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

interface Args {
  username?: string;
  password?: string;
  phone?: string;
  json?: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--username') args.username = argv[++i];
    else if (flag === '--password') args.password = argv[++i];
    else if (flag === '--phone') args.phone = argv[++i];
    else if (flag === '--json') args.json = true;
  }
  return args;
}

function makeTopic(username: string): string {
  const slug = username.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `cibersec-${slug || 'user'}-${randomBytes(6).toString('hex')}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let { username, password, phone } = args;

  if (!username || !password || !phone) {
    const rl = readline.createInterface({ input, output });
    if (!username) username = (await rl.question('Username: ')).trim();
    if (!password) password = (await rl.question('Password: ')).trim();
    if (!phone) phone = (await rl.question('Tailscale phone hostname (e.g. pixel-8): ')).trim();
    rl.close();
  }

  if (!username || !password || !phone) {
    console.error('username, password and phone are all required.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const ntfyTopic = makeTopic(username);

  if (args.json) {
    console.log(JSON.stringify({ username, passwordHash, ntfyTopic, tailscalePhoneHostname: phone }));
    return;
  }

  console.log('\n=== Enrollment ===\n');
  console.log('Paste this object into the `users` array in src/config/users.ts:\n');
  console.log(
    [
      '  {',
      `    username: ${JSON.stringify(username)},`,
      `    passwordHash: ${JSON.stringify(passwordHash)},`,
      `    ntfyTopic: ${JSON.stringify(ntfyTopic)},`,
      `    tailscalePhoneHostname: ${JSON.stringify(phone)},`,
      '  },',
    ].join('\n'),
  );
  console.log('\nOn your phone, open the ntfy app and subscribe to this topic on your self-hosted server:');
  console.log(`  <NTFY_URL>/${ntfyTopic}`);
  console.log('(NTFY_URL is the tailnet-only URL of your ntfy server, e.g. https://ntfy.<tailnet>.ts.net)\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
