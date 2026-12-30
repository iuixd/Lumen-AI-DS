// Extracts the public React API of each registered component module from
// TypeScript source: every exported component, its props (type, required,
// default, description, deprecation, origin), and the native element or
// library props it inherits. Generated data only — nothing here is authored.
import { createRequire } from "node:module";
import { relative, resolve, sep } from "node:path";

const require = createRequire(import.meta.url);

const MAX_TYPE_LENGTH = 400;
/** Inherited prop sources summarized rather than listed one by one. */
const SUMMARIZED = [
  [/[\\/]@types[\\/]react[\\/]/, "react"],
  [/[\\/]typescript[\\/]lib[\\/]/, "dom"]
];

/**
 * @param {string} root repository root
 * @param {string[]} modules module paths relative to <packageDir>/src, without extension
 * @param {{ packageDir?: string, packageName?: string }} [options] the package
 *   to read (repository-relative directory with a tsconfig.json) and its name;
 *   defaults to @lumen/ui. A prop declared in another package records it as
 *   its origin.
 * @returns {Map<string, { files: string[], exports: object[], helpers: object[], types: object[] }>}
 *   keyed by module path; `helpers` are the public exports that are not
 *   components, such as hooks; `types` are the Lumen types that the props and
 *   helpers use; `files` are the module plus the shadcn-derived internal files it
 *   wraps (repository-relative), the implementation its styles come from
 */
export function extractReactApi(
  root,
  modules,
  { packageDir = "packages/ui", packageName = "@lumen/ui" } = {}
) {
  const ts = require(require.resolve("typescript", { paths: [resolve(root, "packages/ui")] }));
  const uiDir = resolve(root, "packages/ui");
  const packageRoot = resolve(root, packageDir);
  const configPath = resolve(packageRoot, "tsconfig.json");
  const config = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
  );
  const files = new Map();
  for (const module of modules) {
    const base = resolve(packageRoot, "src", module);
    const file = [`${base}.tsx`, `${base}.ts`].find((candidate) => ts.sys.fileExists(candidate));
    if (file) files.set(module, file);
  }
  const index = resolve(packageRoot, "src/index.ts");
  const uiIndex = resolve(uiDir, "src/index.ts");
  const program = ts.createProgram([...files.values(), index, uiIndex], {
    ...config.options,
    noEmit: true
  });
  const checker = program.getTypeChecker();
  const asRepoPath = (path) => relative(root, path).split(sep).join("/");

  const exportedBy = (file) =>
    new Set(
      checker
        .getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)))
        .map((item) => item.name)
    );
  const publicNames = exportedBy(index);
  const uiNames = exportedBy(uiIndex);

  const result = new Map();
  for (const [module, file] of files) {
    const types = new Map();
    const sourceFile = program.getSourceFile(file);
    const implementation = implementationFiles(sourceFile);
    const variantDefaults = new Map();
    for (const implementationFile of implementation)
      for (const [name, value] of cvaDefaults(implementationFile))
        if (!variantDefaults.has(name)) variantDefaults.set(name, value);
    const moduleSymbol = sourceFile && checker.getSymbolAtLocation(sourceFile);
    const exports = [];
    const helpers = [];
    for (const exported of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      const symbol =
        exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
      if (
        !(symbol.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable | ts.SymbolFlags.Class))
      )
        continue;
      const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
      if (!declaration) continue;
      const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
      // Components are PascalCase; hooks and helpers are not.
      const propsType = /^[A-Z]/.test(exported.name) ? componentPropsType(type) : null;
      if (!propsType) {
        if (!publicNames.has(exported.name)) continue;
        helpers.push({
          name: exported.name,
          type: truncate(typeText(type)),
          description: documentationOf(symbol)
        });
        collectTypes(type, types);
        continue;
      }
      const described = describeProps(propsType, defaultsFor(declaration, variantDefaults), types);
      exports.push({ export: exported.name, ...described });
    }
    exports.sort((a, b) => a.export.localeCompare(b.export));
    const byName = (a, b) => a.name.localeCompare(b.name);
    result.set(module, {
      files: implementation.map((item) => asRepoPath(item.fileName)),
      exports,
      helpers: helpers.sort(byName),
      types: [...types.values()].filter(Boolean).sort(byName)
    });
  }
  return result;

  /** Props type when `type` is a React component, else null. */
  function componentPropsType(type) {
    const signatures = type.getCallSignatures();
    if (signatures.length > 0) {
      const signature = signatures[0];
      const returnType = checker.typeToString(signature.getReturnType());
      if (!/Element|ReactNode|ReactPortal|JSX/.test(returnType)) return null;
      const parameter = signature.getParameters()[0];
      // A component without parameters takes no props.
      return parameter ? checker.getTypeOfSymbol(parameter) : (checker.getNeverType?.() ?? null);
    }
    return null;
  }

  function documentationOf(symbol) {
    return ts
      .displayPartsToString(symbol.getDocumentationComment(checker))
      .replace(/\s+/g, " ")
      .trim();
  }

  function describeMember(property, defaults = new Map()) {
    const name = property.getName();
    const member = {
      name,
      type: truncate(typeText(checker.getTypeOfSymbol(property))),
      required: !(property.flags & ts.SymbolFlags.Optional),
      description: documentationOf(property)
    };
    if (defaults.has(name)) member.default = defaults.get(name);
    if (property.getJsDocTags(checker).some((tag) => tag.name === "deprecated"))
      member.deprecated = true;
    const origin = originOf(property.getDeclarations()?.[0]?.getSourceFile().fileName ?? "");
    if (origin !== packageName) member.origin = origin;
    return member;
  }

  /**
   * Adds the named Lumen types that `type` uses to `found`, and the types those
   * use. A prop's text says `NavSection[]`; this is what a `NavSection` holds.
   */
  function collectTypes(type, found, depth = 0) {
    if (depth > 6) return;
    const next = (inner) => collectTypes(inner, found, depth + 1);
    const symbol = type.aliasSymbol ?? type.symbol;
    const declaration = symbol?.declarations?.[0];
    const isNamed =
      declaration &&
      (ts.isInterfaceDeclaration(declaration) || ts.isTypeAliasDeclaration(declaration));
    (type.aliasTypeArguments ?? []).forEach(next);
    if (isNamed) {
      const origin = originOf(declaration.getSourceFile().fileName);
      const isLumen = origin.startsWith("@lumen/");
      const values = /^[^A-Za-z]*("|\d|true|false)/.test(typeText(type));
      // Allowed values are already written out in the prop itself.
      if (isLumen && !values) {
        if (found.has(symbol.name)) return;
        found.set(symbol.name, null); // Reserved, because a type can use itself.
        const declared = checker.getDeclaredTypeOfSymbol(symbol);
        const parameters = declaration.typeParameters?.map((item) => item.name.getText()) ?? [];
        const members = ownMembers(declared);
        found.set(symbol.name, {
          name: `${symbol.name}${parameters.length ? `<${parameters.join(", ")}>` : ""}`,
          public: (origin === packageName ? publicNames : uiNames).has(symbol.name),
          ...(origin === packageName ? {} : { origin }),
          description: documentationOf(symbol),
          ...(members.length && !declared.isUnion()
            ? { members: members.map((member) => describeMember(member)) }
            : { type: truncate(sourceText(declaration.type)) })
        });
        if (declared.isUnion()) declared.types.forEach(next);
        members.forEach((member) => next(checker.getTypeOfSymbol(member)));
        return;
      }
      if (!isLumen && !type.isUnion()) {
        if (checker.isArrayType(type) || checker.isTupleType(type) || depth < 3)
          checker.getTypeArguments(type).forEach(next);
        return;
      }
    }
    if (type.isUnionOrIntersection()) return type.types.forEach(next);
    if (checker.isArrayType(type) || checker.isTupleType(type))
      return checker.getTypeArguments(type).forEach(next);
    for (const signature of type.getCallSignatures()) {
      signature.getParameters().forEach((item) => next(checker.getTypeOfSymbol(item)));
      next(signature.getReturnType());
    }
    if (type.symbol && type.symbol.flags & ts.SymbolFlags.TypeLiteral)
      ownMembers(type).forEach((member) => next(checker.getTypeOfSymbol(member)));
  }

  /** The members that Lumen declares; a type can also extend a long React or library type. */
  function ownMembers(type) {
    return checker
      .getPropertiesOfType(type)
      .filter((item) =>
        originOf(item.getDeclarations()?.[0]?.getSourceFile().fileName ?? "").startsWith("@lumen/")
      );
  }

  function sourceText(node) {
    return node ? node.getText().replace(/\s+/g, " ") : "";
  }

  function describeProps(propsType, defaults, types) {
    const props = [];
    const inherited = new Map();
    let element = null;
    const accepted = [];
    for (const property of checker.getPropertiesOfType(propsType)) {
      const name = property.getName();
      accepted.push(name);
      if (name === "key" || name === "ref") continue;
      const declarations = property.getDeclarations() ?? [];
      const declarationFile = declarations[0]?.getSourceFile().fileName ?? "";
      const summarized = SUMMARIZED.find(([pattern]) => pattern.test(declarationFile));
      if (summarized && !element && /^on[A-Z]/.test(name)) {
        // Event handler types carry the rendered element: MouseEventHandler<HTMLButtonElement>.
        element =
          checker
            .typeToString(checker.getTypeOfSymbol(property))
            .match(/\b(HTML\w*Element|SVG\w*Element)\b/)?.[1] ?? null;
      }
      if (summarized) {
        const owner = declarations[0]?.parent;
        const ownerName =
          owner && (ts.isInterfaceDeclaration(owner) || ts.isTypeAliasDeclaration(owner))
            ? owner.name.text
            : summarized[1];
        inherited.set(ownerName, (inherited.get(ownerName) ?? 0) + 1);
        continue;
      }
      const member = describeMember(property, defaults);
      props.push(member);
      if (!member.origin || member.origin === "@lumen/ui")
        collectTypes(checker.getTypeOfSymbol(property), types);
    }
    props.sort((a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name));
    return {
      ...(element ? { element } : {}),
      // Every accepted prop name, inherited ones included; for build-time checks, not serialized.
      accepted,
      props,
      inherits: [...inherited.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => `${name} (${count} props)`)
    };
  }

  /**
   * Readable type text: literal unions are spelled out (agents need the
   * allowed values, not `BadgeSize`), other aliases such as `ReactNode` are
   * kept, and the `undefined` an optional prop adds is dropped.
   */
  function typeText(type) {
    if (type.isUnion()) {
      // cva's VariantProps adds `null`; it is accepted but never meaningful to pass.
      const members = type.types.filter(
        (member) => !(member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null))
      );
      const literal = (member) =>
        member.flags &
        (ts.TypeFlags.StringLiteral |
          ts.TypeFlags.NumberLiteral |
          ts.TypeFlags.BooleanLiteral |
          ts.TypeFlags.Null);
      if (members.length > 0 && members.every(literal)) {
        const numeric = members.every((member) => member.flags & ts.TypeFlags.NumberLiteral);
        const ordered = numeric ? [...members].sort((a, b) => a.value - b.value) : members;
        const parts = ordered.map((member) => checker.typeToString(member));
        const booleans = parts.includes("true") && parts.includes("false");
        return [
          ...(booleans ? ["boolean"] : []),
          ...parts.filter((part) => !booleans || (part !== "true" && part !== "false"))
        ].join(" | ");
      }
    }
    const text = checker.typeToString(
      type,
      undefined,
      ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope
    );
    return text.replace(/ \| undefined\b/g, "").replace(/^undefined \| /, "");
  }

  function originOf(fileName) {
    const match = fileName.match(/node_modules[\\/](@[^\\/]+[\\/][^\\/]+|[^\\/]+)/g);
    if (match) return match[match.length - 1].replace(/^node_modules[\\/]/, "").replace(/\\/g, "/");
    if (resolve(fileName).startsWith(packageRoot)) return packageName;
    if (resolve(fileName).startsWith(uiDir)) return "@lumen/ui";
    return asRepoPath(fileName);
  }

  /** The module plus the `components/internal/` files it imports, transitively. */
  function implementationFiles(sourceFile) {
    const internalDir = resolve(packageRoot, "src/components/internal");
    const seen = new Map([[resolve(sourceFile.fileName), sourceFile]]);
    const queue = [sourceFile];
    while (queue.length > 0) {
      const current = queue.shift();
      for (const statement of current.statements) {
        if (
          !(ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) ||
          !statement.moduleSpecifier
        )
          continue;
        const specifier = statement.moduleSpecifier.text;
        if (!specifier.startsWith(".")) continue;
        const resolved = ts.resolveModuleName(
          specifier,
          current.fileName,
          program.getCompilerOptions(),
          ts.sys
        ).resolvedModule;
        const target = resolved && resolve(resolved.resolvedFileName);
        if (!target || seen.has(target) || !target.startsWith(internalDir)) continue;
        const next = program.getSourceFile(resolved.resolvedFileName);
        if (!next) continue;
        seen.set(target, next);
        queue.push(next);
      }
    }
    return [...seen.values()];
  }

  /** Destructuring defaults (`{ size = "md" }`) and cva `defaultVariants`. */
  function defaultsFor(declaration, variantDefaults) {
    const defaults = new Map();
    const fn = functionOf(declaration);
    const parameter = fn?.parameters?.[0];
    if (parameter && ts.isObjectBindingPattern(parameter.name)) {
      for (const element of parameter.name.elements) {
        const name = (element.propertyName ?? element.name).getText();
        if (element.initializer) defaults.set(name, element.initializer.getText());
      }
    }
    for (const [name, value] of [...cvaDefaults(declaration.getSourceFile()), ...variantDefaults])
      if (!defaults.has(name)) defaults.set(name, value);
    return defaults;
  }

  function functionOf(node) {
    if (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node))
      return node;
    if (ts.isVariableDeclaration(node) && node.initializer) return functionOf(node.initializer);
    if (ts.isCallExpression(node)) {
      const inner = node.arguments.find(
        (argument) =>
          ts.isArrowFunction(argument) ||
          ts.isFunctionExpression(argument) ||
          ts.isCallExpression(argument)
      );
      return inner ? functionOf(inner) : null;
    }
    if (ts.isAsExpression(node) || ts.isParenthesizedExpression(node))
      return functionOf(node.expression);
    return null;
  }

  function cvaDefaults(sourceFile) {
    const found = new Map();
    const visit = (node) => {
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText() === "defaultVariants" &&
        ts.isObjectLiteralExpression(node.initializer)
      ) {
        for (const property of node.initializer.properties) {
          if (ts.isPropertyAssignment(property))
            found.set(property.name.getText().replace(/["']/g, ""), property.initializer.getText());
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    return found;
  }

  function truncate(text) {
    return text.length > MAX_TYPE_LENGTH ? `${text.slice(0, MAX_TYPE_LENGTH)}…` : text;
  }
}
