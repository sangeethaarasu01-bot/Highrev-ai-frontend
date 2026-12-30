import type { Deployment, DeploymentRun } from "@/lib/api/deployment";
import type { ArtifactCategory, PublicGeneratedArtifact, SalesforceComponentMapping } from "@/lib/api/types";

export const MANIFEST_ID = "manifest";

export type PlannedFile = { category: ArtifactCategory; component: SalesforceComponentMapping };
export type TreeFile = {
  id: string;
  name: string;
  path: string;
  artifact?: PublicGeneratedArtifact;
  planned?: PlannedFile;
};

/** The files code generation is expected to create for a design. Mirrors the server's paths. */
export function plannedFiles(components: SalesforceComponentMapping[]): TreeFile[] {
  const files = new Map<string, TreeFile>();
  for (const component of components) {
    const { componentType, apiName: name, parentObjectApiName: parent } = component;
    const reused = component.existence === "existing";
    const add = (category: ArtifactCategory, folder: string, ...names: string[]) => {
      for (const fileName of reused ? names.slice(0, 1) : names) {
        const path = `force-app/main/default/${folder}/${fileName}`;
        files.set(path.toLowerCase(), { id: `planned:${path}`, name: fileName, path, planned: { category, component } });
      }
    };
    const test = `${name.slice(0, 36)}Test`;
    switch (componentType) {
      case "apex_class":
        add("apex", "classes", `${name}.cls`, `${name}.cls-meta.xml`, `${test}.cls`, `${test}.cls-meta.xml`);
        break;
      case "apex_trigger":
        add("apex", "triggers", `${name}.trigger`, `${name}.trigger-meta.xml`);
        break;
      case "lwc":
        add("lwc", `lwc/${name}`, `${name}.js`, `${name}.html`, `${name}.css`, `${name}.js-meta.xml`);
        break;
      case "record_triggered_flow":
      case "screen_flow":
        add("flow", "flows", `${name}.flow-meta.xml`);
        break;
      case "custom_object":
        add("metadata", `objects/${name}`, `${name}.object-meta.xml`);
        break;
      case "new_field":
        if (parent) add("metadata", `objects/${parent}/fields`, `${name}.field-meta.xml`);
        break;
      case "validation_rule":
        if (parent) add("metadata", `objects/${parent}/validationRules`, `${name}.validationRule-meta.xml`);
        break;
      case "permission_set":
        add("metadata", "permissionsets", `${name}.permissionset-meta.xml`);
        break;
    }
  }
  return [...files.values()];
}
export type TreeFolder = { name: string; path: string; folders: TreeFolder[]; files: TreeFile[] };

export function buildFileTree(files: TreeFile[]): TreeFolder {
  const root: TreeFolder = { name: "", path: "", folders: [], files: [] };
  for (const file of files) {
    let folder = root;
    for (const name of file.path.split("/").slice(0, -1)) {
      let next = folder.folders.find((item) => item.name === name);
      if (!next) {
        next = { name, path: folder.path ? `${folder.path}/${name}` : name, folders: [], files: [] };
        folder.folders.push(next);
      }
      folder = next;
    }
    folder.files.push(file);
  }
  const sort = (folder: TreeFolder) => {
    folder.folders.sort((a, b) => a.name.localeCompare(b.name));
    folder.files.sort((a, b) => a.name.localeCompare(b.name));
    folder.folders.forEach(sort);
  };
  sort(root);
  return root;
}

/** Mirrors the server: files that ship together as one Salesforce component. */
export function componentKey(file: PublicGeneratedArtifact) {
  if (file.category === "apex") {
    return `${file.packagePath.includes("triggers/") ? "trigger" : "class"}:${file.apiName}`.toLowerCase();
  }
  if (file.category === "lwc") return `lwc:${file.apiName}`.toLowerCase();
  return `${file.kind}:${file.parentObjectApiName ?? ""}.${file.apiName}`.toLowerCase();
}

export function excludedComponents(files: PublicGeneratedArtifact[]) {
  return new Set(files.filter((file) => file.status === "rejected").map(componentKey));
}

export function defaultFile(files: PublicGeneratedArtifact[]) {
  return (
    files.find((file) => file.action !== "reuse" && file.kind !== "apex_meta" && file.kind !== "lwc_css") ??
    files[0]
  );
}

/** The latest run, if it still describes these files and this org. */
export function currentRun(deployment: Deployment | undefined): DeploymentRun | undefined {
  const run = deployment?.latest;
  if (!run) return undefined;
  if (run.status === "running") return run;
  return run.fingerprint === deployment.manifest.fingerprint && run.connectionId === deployment.org?.id
    ? run
    : undefined;
}

export function orgKind(org: NonNullable<Deployment["org"]>) {
  if (org.environment === "sandbox") return "Sandbox";
  return org.developerEdition ? "Developer Edition" : "Production";
}

export type TokenKind = "plain" | "comment" | "string" | "keyword" | "number" | "tag" | "attr" | "type";
export type Token = { kind: TokenKind; text: string };
type Language = PublicGeneratedArtifact["language"];

const words = (list: string) => new Set(list.split(" "));
const APEX = words(
  "abstract after before break catch class continue delete do else enum extends final finally for get global if implements inherited insert instanceof interface merge new null on override private protected public return set static super switch testmethod this throw transient trigger try undelete update upsert virtual void when while with without sharing true false webservice",
);
const JS = words(
  "async await break case catch class const continue default delete do else export extends false finally for from function get if import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while yield",
);

const CODE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|(@?[A-Za-z_$][\w$]*)/g;
const CSS = /(\/\*[\s\S]*?(?:\*\/|$))|('[^'\n]*'|"[^"\n]*")|(#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|fr)?)|([.#:]?[A-Za-z_-][\w-]*)(?=\s*:)|([.#][A-Za-z_-][\w-]*|:[a-z-]+)/g;
const MARKUP = /(<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$))|(<\/?[?!]?[A-Za-z][\w:.-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)(\??\/?>)?/g;
const ATTR = /("[^"]*"|'[^']*')|(\{[^}]*\})|([\w:.@-]+)/g;

function scan(source: string, pattern: RegExp, emit: (match: RegExpExecArray, push: Push) => void) {
  const tokens: Token[] = [];
  const push: Push = (kind, text) => {
    if (!text) return;
    const last = tokens.at(-1);
    if (last?.kind === kind) last.text += text;
    else tokens.push({ kind, text });
  };
  let index = 0;
  for (const match of source.matchAll(pattern)) {
    push("plain", source.slice(index, match.index));
    emit(match as RegExpExecArray, push);
    index = match.index + match[0].length;
  }
  push("plain", source.slice(index));
  return tokens;
}
type Push = (kind: TokenKind, text: string) => void;

/** Splits source into colored tokens whose text joins back to the original. */
export function highlight(source: string, language: Language): Token[] {
  if (source.length > 150_000) return [{ kind: "plain", text: source }];
  if (language === "xml" || language === "html") {
    return scan(source, MARKUP, (m, push) => {
      if (m[1]) return push("comment", m[1]);
      push("tag", m[2]!);
      for (const token of scan(m[3] ?? "", ATTR, (a, add) =>
        add(a[1] ? "string" : a[2] ? "type" : "attr", a[0]),
      )) {
        push(token.kind, token.text);
      }
      push("tag", m[4] ?? "");
    });
  }
  if (language === "css") {
    return scan(source, CSS, (m, push) =>
      push(m[1] ? "comment" : m[2] ? "string" : m[3] ? "number" : m[4] ? "attr" : "type", m[0]),
    );
  }
  return scan(source, CODE, (m, push) => {
    if (m[1]) return push("comment", m[1]);
    if (m[2]) return push("string", m[2]);
    if (m[3]) return push("number", m[3]);
    const word = m[0];
    const keyword = language === "apex" ? APEX.has(word.toLowerCase()) : JS.has(word);
    push(keyword ? "keyword" : /^[@A-Z]/.test(word) ? "type" : "plain", word);
  });
}
