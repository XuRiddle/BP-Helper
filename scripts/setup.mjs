import { randomBytes } from 'node:crypto';
import { chmod, copyFile, mkdir, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const secretsDirectory = resolve(root, '.local/secrets');
await mkdir(secretsDirectory, { recursive: true, mode: 0o700 });
if (process.platform !== 'win32') await chmod(secretsDirectory, 0o700);
for (const name of ['db-admin-password', 'db-app-password']) {
  try {
    await writeFile(resolve(root, `.local/secrets/${name}.txt`), randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o444 });
    console.log(`Created local secret file: ${name}`);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.log(`Preserved existing secret file: ${name}`);
  }
  // Compose bind mounts retain file permissions; different container users need read access.
  // The 0700 parent directory keeps these 0444 files private on the Linux host.
  if (process.platform !== 'win32') await chmod(resolve(secretsDirectory, `${name}.txt`), 0o444);
}
try {
  await copyFile(resolve(root, '.env.example'), resolve(root, '.env'), constants.COPYFILE_EXCL);
  console.log('Created .env from .env.example');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Preserved existing .env');
}
