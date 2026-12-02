import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const root = path.resolve("apps/web/src");
const scopedRoots = ["features", "hooks"];
const limits = { functionLines: 240, complexity: 22 };
const failures = [];

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collect(fullPath);
    return /\.(ts|tsx)$/.test(entry.name) ? [fullPath] : [];
  }));
  return files.flat();
}

function isFunction(node) {
  return ts.isFunctionDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isArrowFunction(node);
}

function getComplexity(node) {
  let complexity = 1;
  function visit(child) {
    if (child !== node && isFunction(child)) return;
    if (
      ts.isIfStatement(child) ||
      ts.isConditionalExpression(child) ||
      ts.isForStatement(child) ||
      ts.isForInStatement(child) ||
      ts.isForOfStatement(child) ||
      ts.isWhileStatement(child) ||
      ts.isDoStatement(child) ||
      ts.isCatchClause(child) ||
      ts.isCaseClause(child)
    ) complexity += 1;
    if (
      ts.isBinaryExpression(child) &&
      [
        ts.SyntaxKind.AmpersandAmpersandToken,
        ts.SyntaxKind.BarBarToken,
        ts.SyntaxKind.QuestionQuestionToken,
      ].includes(child.operatorToken.kind)
    ) complexity += 1;
    ts.forEachChild(child, visit);
  }
  ts.forEachChild(node, visit);
  return complexity;
}

function inspectFunctions(sourceFile, filePath) {
  function visit(node) {
    if (isFunction(node)) {
      const start = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
      const end = sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
      const lines = end - start + 1;
      const complexity = getComplexity(node);
      const relative = path.relative(process.cwd(), filePath);
      if (lines > limits.functionLines) {
        failures.push(`${relative}: function spans ${lines} lines (limit ${limits.functionLines})`);
      }
      if (complexity > limits.complexity) {
        failures.push(`${relative}: function complexity ${complexity} (limit ${limits.complexity})`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
}

for (const folder of scopedRoots) {
  const files = await collect(path.join(root, folder));
  for (const filePath of files) {
    const source = await readFile(filePath, "utf8");
    const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);
    inspectFunctions(sourceFile, filePath);
  }
}

if (failures.length) {
  process.stderr.write(`Frontend architecture checks failed:\n- ${failures.join("\n- ")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Frontend architecture checks passed.\n");
}
