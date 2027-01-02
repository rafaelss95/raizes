import ts from 'typescript';
import type { ScriptFile } from '#source/checks/syntax-tree';
import { nodesIn, parsedScript } from '#source/checks/syntax-tree';

const EXTREME_PATTERN = /^Math\.(?:max|min)$/u;

export function spreadProblems(file: ScriptFile): ReadonlyArray<string> {
  const source = parsedScript(file);
  return nodesIn(source).flatMap((node) =>
    ts.isCallExpression(node) &&
    EXTREME_PATTERN.test(node.expression.getText(source)) &&
    node.arguments.some((argument) => ts.isSpreadElement(argument))
      ? [
          `${file.path} spreads a list into ${node.expression.getText(source)}, which stops a phone when the family grows; use source/domain/extremes.ts`,
        ]
      : [],
  );
}
