import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * A module is imported before the texts of the hotel are there, so a text looked up while it is imported stays the
 * English fallback for good. Look it up where it is shown: in a component, a function, or a getter (`get label()`).
 */
const LOOKS_UP = /\b(?:LocalizeText|localizeWithFallback|localizeOrFallback|localizeServerText)\(/;
const CALLED = /^(?:LocalizeText|localizeWithFallback|localizeOrFallback|localizeServerText)$/;
/** Functions handed to these run at once. */
const RUNS_AT_ONCE = /^(?:map|flatMap|filter|reduce|forEach)$/;

const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);

        if (statSync(path).isDirectory()) return walk(path);

        return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });

const runsLater = (node: ts.Node): boolean => {
    if (!ts.isFunctionLike(node)) return false;

    const call = node.parent;
    const isHandedOver = ts.isCallExpression(call) && (call.arguments as readonly ts.Node[]).includes(node);

    return !(isHandedOver && ts.isPropertyAccessExpression(call.expression) && RUNS_AT_ONCE.test(call.expression.name.text));
};

const lookedUpAtImport = (path: string, text: string): string[] => {
    const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const found: string[] = [];
    const visit = (node: ts.Node) => {
        if (runsLater(node)) return;
        if (ts.isCallExpression(node) && CALLED.test(node.expression.getText())) {
            found.push(`${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
        }

        ts.forEachChild(node, visit);
    };

    visit(source);

    return found;
};

describe('texts of the hotel', () => {
    it('are never looked up while a module is imported', () => {
        const found = walk('src').flatMap((path) => {
            const text = readFileSync(path, 'utf8');

            return LOOKS_UP.test(text) ? lookedUpAtImport(path.split('\\').join('/'), text) : [];
        });

        expect(found).toEqual([]);
    }, 60_000);

    it('are found where they are, and left alone where they wait', () => {
        const early = "const A = { label: localizeWithFallback('a', 'A') };\nconst B = ['b'].map((key) => LocalizeText(key));";
        const late = "const A = { get label() { return localizeWithFallback('a', 'A'); } };\nconst B = () => LocalizeText('b');";

        expect(lookedUpAtImport('a.ts', early)).toEqual(['a.ts:1', 'a.ts:2']);
        expect(lookedUpAtImport('a.ts', late)).toEqual([]);
    });
});
