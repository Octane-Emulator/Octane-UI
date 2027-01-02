#!/usr/bin/env node
// Collects the packages that end up in the client (the runtime dependencies of this repo and of the renderer next to
// it, with everything those bring along) and their license texts, for the "Third-party licenses" window of the help.
//
// Writes src/assets/third-party-licenses.json. Run it after a change of the runtime dependencies, with both installed.
//
// Usage: node scripts/third-party-licenses.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const RENDERER = ['Octane-Renderer', 'octane-renderer'].map((name) => resolve(ROOT, '..', name)).find(existsSync);

if (!RENDERER) throw new Error('The renderer is not next to this folder.');

const OUTPUT = join(ROOT, 'src/assets/third-party-licenses.json');
const OWN = /^@octane\//;
// Types only: nothing of them is in the built client.
const TYPES = /^@types\/|^csstype$|^@webgpu\/types$/;

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** The folder a package resolves to from `from`, as Node looks it up. */
const findPackage = (name, from) => {
    for (let folder = from; ; folder = dirname(folder)) {
        const candidate = join(folder, 'node_modules', name);

        if (existsSync(join(candidate, 'package.json'))) return candidate;
        if (dirname(folder) === folder) return null;
    }
};

const licenseText = (folder) => {
    const file = readdirSync(folder).find((name) => /^(licen[cs]e|copying)(\.|-|$)/i.test(name));

    return file ? readFileSync(join(folder, file), 'utf8').replace(/\r\n/g, '\n').trim() : '';
};

const found = new Map();

const collect = (dependencies, from) => {
    for (const name of Object.keys(dependencies ?? {})) {
        if (OWN.test(name) || TYPES.test(name)) continue;

        const folder = findPackage(name, from);

        if (!folder) throw new Error(`${name} is not installed (looked from ${from})`);

        const manifest = readJson(join(folder, 'package.json'));
        const id = `${name}@${manifest.version}`;

        if (found.has(id)) continue;

        const license = typeof manifest.license === 'string' ? manifest.license : (manifest.license?.type ?? '');

        found.set(id, { name, version: manifest.version, license, text: licenseText(folder) || `License: ${license}` });
        collect(manifest.dependencies, folder);
    }
};

collect(readJson(join(ROOT, 'package.json')).dependencies, ROOT);
collect(readJson(join(RENDERER, 'package.json')).dependencies, RENDERER);

for (const name of readdirSync(join(RENDERER, 'packages'))) {
    const folder = join(RENDERER, 'packages', name);

    if (existsSync(join(folder, 'package.json'))) collect(readJson(join(folder, 'package.json')).dependencies, folder);
}

const list = [...found.values()].sort((a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version, 'en'));

writeFileSync(OUTPUT, `${JSON.stringify(list, null, 4)}\n`);
console.log(`[third-party-licenses] ${list.length} packages`);
