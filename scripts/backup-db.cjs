require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pipeline } = require('node:stream/promises');

async function main() {
  const projectRoot = path.resolve(__dirname, '..');
  const backupDirectory = path.resolve(projectRoot, process.env.BACKUP_DIR || 'backups');
  const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const backupPath = path.join(backupDirectory, `jogos_beneficentes_${timestamp}.dump`);
  const temporaryPath = `${backupPath}.partial`;

  fs.mkdirSync(backupDirectory, { recursive: true, mode: 0o700 });
  const output = fs.createWriteStream(temporaryPath, { flags: 'wx', mode: 0o600 });
  const dump = spawn(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'api-jogos-db',
      'pg_dump',
      '--format=custom',
      '--no-owner',
      '--no-acl',
      '--username=jogos_user',
      '--dbname=jogos_beneficentes',
    ],
    { cwd: projectRoot, stdio: ['ignore', 'pipe', 'inherit'] },
  );

  const exitCode = new Promise((resolve, reject) => {
    dump.once('error', reject);
    dump.once('close', resolve);
  });

  try {
    const [, code] = await Promise.all([
      pipeline(dump.stdout, output),
      exitCode,
    ]);
    if (code !== 0) throw new Error(`pg_dump terminou com código ${code}.`);
    fs.renameSync(temporaryPath, backupPath);
    console.log(`Backup criado: ${backupPath}`);
  } catch (error) {
    dump.kill();
    output.destroy();
    if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath);
    throw error;
  }
}

main().catch((error) => {
  console.error('Falha ao criar backup local do PostgreSQL:', error);
  process.exitCode = 1;
});
