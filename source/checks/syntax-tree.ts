import { extname } from 'node:path';
import ts from 'typescript';

const TSX_EXTENSION = '.tsx';

export function importedNames(source: ts.SourceFile): ReadonlyArray<string> {
  return source.statements.flatMap((statement) =>
    (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) &&
    statement.moduleSpecifier != null &&
    ts.isStringLiteral(statement.moduleSpecifier)
      ? [statement.moduleSpecifier.text]
      : [],
  );
}

export function isTsxFile(path: string): boolean {
  return extname(path) === TSX_EXTENSION;
}

export function nodesIn(source: ts.SourceFile): ReadonlyArray<ts.Node> {
  const nodes: ts.Node[] = [];
  const visit = (node: ts.Node): void => {
    nodes.push(node);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return nodes;
}

export function parsedScript({ path, text }: ScriptFile): ts.SourceFile {
  const kind = isTsxFile(path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
}

export type ScriptFile = { path: string; text: string };
