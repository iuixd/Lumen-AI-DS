import ts from "typescript";
import { finding, parseSource, resolveModule } from "../context.mjs";

export const id = "stories";
export const title = "Storybook story targets";

/** Top-level Storybook sections that component-family stories may live under. */
export const allowedSections = [
  "Actions",
  "Forms",
  "File upload",
  "Navigation",
  "Menus and overlays",
  "Feedback",
  "Data display",
  "Layout",
  "Brand",
  "AI Components"
];

const unwrap = (node) => {
  while (
    node &&
    (ts.isSatisfiesExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isParenthesizedExpression(node))
  )
    node = node.expression;
  return node;
};

/** Reads `title` and `component` from a CSF file's default export. */
export function readStoryMeta(sourceFile) {
  const variables = new Map();
  const imports = new Map();
  let exported = null;
  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement) && statement.importClause) {
      const specifier = statement.moduleSpecifier.text;
      const { name, namedBindings } = statement.importClause;
      if (name) imports.set(name.text, specifier);
      if (namedBindings && ts.isNamedImports(namedBindings))
        for (const element of namedBindings.elements) imports.set(element.name.text, specifier);
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name) && declaration.initializer)
          variables.set(declaration.name.text, declaration.initializer);
    } else if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
      exported = statement.expression;
    }
  }
  let meta = unwrap(exported);
  if (meta && ts.isIdentifier(meta)) meta = unwrap(variables.get(meta.text));
  if (!meta || !ts.isObjectLiteralExpression(meta)) return null;

  const property = (name) =>
    meta.properties.find(
      (item) => ts.isPropertyAssignment(item) && item.name.getText(sourceFile) === name
    )?.initializer;
  const titleNode = property("title");
  const componentNode = property("component");
  const componentRoot =
    componentNode && ts.isPropertyAccessExpression(componentNode)
      ? componentNode.expression
      : componentNode;
  return {
    title: titleNode && ts.isStringLiteralLike(titleNode) ? titleNode.text : null,
    component: componentRoot && ts.isIdentifier(componentRoot) ? componentRoot.text : null,
    componentImport:
      componentRoot && ts.isIdentifier(componentRoot) ? imports.get(componentRoot.text) : null
  };
}

export function run(context) {
  const findings = [];
  const titles = new Map();

  for (const component of context.registry.components) {
    const source = component.implementations.react.source;
    for (const reference of component.storybook.references) {
      const path = reference.path;
      if (!path.endsWith(".stories.tsx") && !path.endsWith(".stories.ts")) {
        findings.push(
          finding(
            "unverifiable",
            `${path} is not a CSF story file; target not checked`,
            component.id
          )
        );
        continue;
      }
      const meta = readStoryMeta(parseSource(context, path));
      if (!meta || !meta.title) {
        findings.push(finding("error", `${path} has no static default-export title`, component.id));
        continue;
      }
      if (titles.has(meta.title))
        findings.push(
          finding(
            "error",
            `${path} reuses story title "${meta.title}" from ${titles.get(meta.title)}`,
            component.id
          )
        );
      titles.set(meta.title, path);

      const section = meta.title.split("/")[0];
      if (!allowedSections.includes(section))
        findings.push(
          finding(
            "error",
            `${path} title "${meta.title}" is outside the allowed sections (${allowedSections.join(", ")})`,
            component.id
          )
        );

      if (!meta.component)
        findings.push(finding("warning", `${path} does not declare meta.component`, component.id));
      else if (!meta.componentImport)
        findings.push(
          finding(
            "unverifiable",
            `${path} meta.component ${meta.component} is not imported`,
            component.id
          )
        );
      else if (resolveModule(context, path, meta.componentImport) !== source)
        findings.push(
          finding(
            "error",
            `${path} meta.component ${meta.component} comes from ${meta.componentImport}, not the registered source ${source}`,
            component.id
          )
        );
    }
  }

  return findings;
}
