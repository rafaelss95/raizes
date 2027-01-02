import ts from 'typescript';
import type { ScriptFile } from '#source/checks/syntax-tree';
import { nodesIn, parsedScript } from '#source/checks/syntax-tree';

const CANVAS_TAG = 'canvas';
const CLIENT_FOLDER = 'source/client/';
const TAG_PATTERN = /(?<![$?])<\/?[a-z][\w-]*(?=[\s/>]|$)/u;
const creationNames = new Set(['createElement', 'createElementNS', 'insertAdjacentHTML']);
const markupNames = new Set(['innerHTML', 'outerHTML']);

export function handmadeMarkupCount(file: ScriptFile): number {
  const source = parsedScript(file);
  return nodesIn(source).filter((node) => isHandmade(node)).length;
}

export function handmadeMarkupProblems(files: ReadonlyArray<ScriptFile>): ReadonlyArray<string> {
  return files.flatMap((file) => {
    const count = file.path.startsWith(CLIENT_FOLDER) ? handmadeMarkupCount(file) : 0;
    return count === 0
      ? []
      : [`${file.path} writes markup by hand ${String(count)} times; draw it with React`];
  });
}

function isCreation({ arguments: values, expression }: ts.CallExpression): boolean {
  const [tag] = values;
  return (
    ts.isPropertyAccessExpression(expression) &&
    creationNames.has(expression.name.text) &&
    !(tag != null && ts.isStringLiteral(tag) && tag.text === CANVAS_TAG)
  );
}

function isHandmade(node: ts.Node): boolean {
  if (ts.isCallExpression(node)) {
    return isCreation(node);
  }
  if (ts.isPropertyAccessExpression(node)) {
    return markupNames.has(node.name.text);
  }
  return (ts.isStringLiteralLike(node) || isTemplatePart(node)) && TAG_PATTERN.test(node.text);
}

function isTemplatePart(
  node: ts.Node,
): node is ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail {
  return ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node);
}
