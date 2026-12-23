import ts from "typescript";
import { finding, parseSource } from "../context.mjs";

export const id = "exports";
export const title = "React export names";

const hasExportModifier = (node) =>
  ts.canHaveModifiers(node) &&
  (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);

/** Value (non-type) names a module exports, plus whether it has unresolvable `export *`. */
export function declaredExports(sourceFile) {
  const names = new Set();
  let hasStar = false;
  for (const statement of sourceFile.statements) {
    if (ts.isExportDeclaration(statement)) {
      if (statement.isTypeOnly) continue;
      if (!statement.exportClause) hasStar = true;
      else if (ts.isNamedExports(statement.exportClause))
        for (const element of statement.exportClause.elements)
          if (!element.isTypeOnly) names.add(element.name.text);
    } else if (hasExportModifier(statement)) {
      if (ts.isVariableStatement(statement))
        for (const declaration of statement.declarationList.declarations)
          if (ts.isIdentifier(declaration.name)) names.add(declaration.name.text);
      if (
        (ts.isClassDeclaration(statement) || ts.isFunctionDeclaration(statement)) &&
        statement.name
      )
        names.add(statement.name.text);
    }
  }
  return { names, hasStar };
}

/**
 * Every registered React export must be a value its source module declares.
 * Module coverage of `packages/ui/src/index.ts` is checked by the registry
 * check; this check proves the registry's export *names* are real.
 */
export function run(context) {
  const findings = [];
  for (const component of context.registry.components) {
    const react = component.implementations.react;
    if (!react.source) continue;
    const { names, hasStar } = declaredExports(parseSource(context, react.source));
    if (names.has(react.export)) continue;
    findings.push(
      hasStar
        ? finding(
            "unverifiable",
            `${react.export} may come from an unresolved export * in ${react.source}`,
            component.id
          )
        : finding("error", `${react.source} does not export ${react.export}`, component.id)
    );
  }
  return findings;
}
