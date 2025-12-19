import log from 'loglevel';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { randomUUID } from 'node:crypto';
import dotenv from 'dotenv';
import archiver from 'archiver';

log.setLevel(log.levels.INFO);

const runCommand = (command: string) => {
  try {
    execSync(command, { stdio: 'inherit' });
  } catch (err) {
    log.error('Command failed:', command);
    throw err;
  }
};

const copyFolder = (src: string, dest: string) => {
  fs.mkdirSync(dest, { recursive: true });
  for (const file of fs.readdirSync(src)) {
    const srcPath = path.join(src, file);
    const destPath = path.join(dest, file);
    if (fs.lstatSync(srcPath).isDirectory()) {
      copyFolder(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
};

const zipFolder = (source: string, out: string) => {
  const archive = archiver('zip', { zlib: { level: 9 } });
  const stream = fs.createWriteStream(`${out}.zip`);

  return new Promise<void>((resolve, reject) => {
    archive
      .directory(source, false)
      .on('error', (err) => reject(err))
      .pipe(stream);

    stream.on('close', () => resolve());
    archive.finalize().then();
  });
};

const buildChromium = async (mode: string) => {
  dotenv.config();

  log.info('Building for Chromium');
  runCommand(`npm run build${mode ? `:${mode}` : ''}`);

  fs.rmSync('dist/.vite', { recursive: true, force: true });
  copyFolder('src/_locales', 'dist/_locales');
  await zipFolder('dist', 'chromium');
};

const substituteFile = (from: string, to: string, direction: 'fwd' | 'rev') => {
  const fwd = direction === 'fwd';
  fs.renameSync(to, fwd ? `${to}.tmp` : from);
  fs.renameSync(fwd ? from :`${to}.tmp`, to);
};

const buildFirefox = async (mode: string) => {
  substituteFile('manifest.moz.json', 'manifest.json', 'fwd');
  substituteFile('.env.moz', '.env', 'fwd');

  dotenv.config();

  const uuid = process.env.MOZ_ID || randomUUID();
  log.info(`Building for Firefox ${uuid}`);

  let stopped = false;
  try {
    runCommand(`npm run build${mode ? `:${mode}` : ''}`);
  } catch (e) {
    stopped = true;
  } finally {
    substituteFile('manifest.moz.json', 'manifest.json', 'rev');
    substituteFile('.env.moz', '.env', 'rev');
  }

  if (stopped) {
    return;
  }

  fs.rmSync('dist/.vite', { recursive: true, force: true });
  copyFolder('src/_locales', 'dist/_locales');

  const manifestPath = 'dist/manifest.json';
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  manifest.browser_specific_settings = {
    gecko: { id: `{${uuid}}` }
  };
  manifest.background.scripts = [manifest.background.service_worker];
  delete manifest.background.service_worker;

  manifest.web_accessible_resources.forEach((res: any) => {
    delete res.use_dynamic_url;
  });

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  await zipFolder('dist', 'firefox');
};

const main = async () => {
  const browser = process.argv[2];
  const mode = process.argv[3];

  if (!browser) {
    await buildChromium(mode);
    await buildFirefox(mode);
  } else if (browser === 'chromium') {
    await buildChromium(mode);
  } else if (browser === 'firefox') {
    await buildFirefox(mode);
  } else {
    log.error('Invalid browser');
  }
};

main().catch(err => {
  log.error('Build failed:', err);
});
