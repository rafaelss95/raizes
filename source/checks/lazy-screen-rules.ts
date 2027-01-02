import ts from 'typescript';
import type { ScriptFile } from '#source/checks/syntax-tree';
import { parsedScript } from '#source/checks/syntax-tree';

const IMPORT_PREFIX = '#';
const START_FILE = 'source/client/main.ts';
const extensions = ['.ts', '.tsx'] as const;
const laterNames = [
  '@base-ui/',
  '#source/client/texts/page-texts',
  '#source/client/windows/register-screen',
] as const;

export function lazyScreenProblems(files: ReadonlyArray<ScriptFile>): ReadonlyArray<string> {
  const fileByPath = new Map(files.map((file) => [file.path, file]));
  const problems: string[] = [];
  const reached = new Set([START_FILE]);
  for (const path of reached) {
    const file = fileByPath.get(path);
    for (const name of file == null ? [] : runningImports(file)) {
      if (laterNames.some((later) => name.startsWith(later))) {
        problems.push(
          `${path} brings ${name} into the first load; load it with import() from a page part`,
        );
        continue;
      }
      const next = extensions
        .map((extension) => `${name.slice(IMPORT_PREFIX.length)}${extension}`)
        .find((candidate) => fileByPath.has(candidate));
      if (next != null) {
        reached.add(next);
      }
    }
  }
  return problems;
}

function runningImports(file: ScriptFile): ReadonlyArray<string> {
  return parsedScript(file).statements.flatMap((statement) =>
    ts.isImportDeclaration(statement) &&
    statement.importClause?.phaseModifier !== ts.SyntaxKind.TypeKeyword &&
    ts.isStringLiteral(statement.moduleSpecifier)
      ? [statement.moduleSpecifier.text]
      : [],
  );
}
