// Creates every missing .env from the .env.example next to it. An existing
// .env is never overwritten (the copy fails if the target exists), so this is
// safe to re-run, e.g. after a new package with its own .env.example lands.
import { constants, copyFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

const packageDirs = ['apps', 'packages', 'functions'].flatMap((group) =>
  readdirSync(path.join(root, group), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(group, entry.name)),
);

for (const dir of packageDirs) {
  const example = path.join(root, dir, '.env.example');
  if (!existsSync(example)) continue;

  const target = path.join(dir, '.env');
  try {
    copyFileSync(example, path.join(root, target), constants.COPYFILE_EXCL);
    console.log(`created  ${target}`);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.log(`exists   ${target}, left untouched`);
  }
}
