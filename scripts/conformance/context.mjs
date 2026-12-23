import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

/**
 * Repository access used by every conformance check. Checks receive this
 * object instead of touching the filesystem directly, so tests can supply an
 * in-memory repository (see `createMemoryContext`).
 */
export function createRepositoryContext(root, generated) {
  return {
    root,
    ...generated,
    exists: (path) => existsSync(resolve(root, path)),
    read: (path) => readFileSync(resolve(root, path), "utf8")
  };
}

export function createMemoryContext(files, generated = {}) {
  const normalized = new Map(Object.entries(files));
  return {
    root: "/memory",
    ...generated,
    exists: (path) => normalized.has(path),
    read: (path) => {
      if (!normalized.has(path)) throw new Error(`ENOENT: ${path}`);
      return normalized.get(path);
    }
  };
}

export function parseSource(context, path) {
  const kind = path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(path, context.read(path), ts.ScriptTarget.Latest, true, kind);
}

/** Resolves a relative module specifier to an existing repository path. */
export function resolveModule(context, fromPath, specifier) {
  if (!specifier.startsWith(".")) return null;
  const base = fromPath.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (part === "..") base.pop();
    else if (part !== ".") base.push(part);
  }
  const stem = base.join("/").replace(/\.(m?js|tsx?)$/, "");
  return (
    [".ts", ".tsx", "/index.ts", "/index.tsx"].map((ext) => stem + ext).find(context.exists) ?? null
  );
}

export const finding = (level, message, component = null) => ({ level, component, message });
