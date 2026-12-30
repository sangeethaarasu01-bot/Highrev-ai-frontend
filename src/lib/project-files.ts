export const PROJECT_NAME_MAX_LENGTH = 150;
export const PROJECT_PROMPT_MAX_LENGTH = 8_000;
export const PROJECT_MAX_DOCUMENTS = 10;
export const PROJECT_MAX_FILE_BYTES = 10 * 1024 * 1024;

export const PROJECT_ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".txt"] as const;

export const PROJECT_ACCEPT = ".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/octet-stream",
  "text/plain",
]);

export type SelectedProjectFile = {
  id: string;
  file: File;
};

export function getFileExtension(filename: string): string {
  const index = filename.lastIndexOf(".");
  return index >= 0 ? filename.slice(index).toLowerCase() : "";
}

export function isAllowedProjectFile(file: File): boolean {
  const extension = getFileExtension(file.name);
  if (!PROJECT_ALLOWED_EXTENSIONS.includes(extension as (typeof PROJECT_ALLOWED_EXTENSIONS)[number])) {
    return false;
  }
  const mimeType = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  return !mimeType || ALLOWED_MIME_TYPES.has(mimeType);
}

export function fileIdentity(file: File): string {
  return `${file.name.toLowerCase()}:${file.size}:${file.lastModified}`;
}

export type ProjectFileSelectionResult = {
  accepted: SelectedProjectFile[];
  errors: string[];
};

export function selectProjectFiles(
  incoming: File[],
  existing: SelectedProjectFile[],
): ProjectFileSelectionResult {
  const errors: string[] = [];
  const accepted: SelectedProjectFile[] = [];
  const seen = new Set(existing.map((item) => fileIdentity(item.file)));

  for (const file of incoming) {
    if (!isAllowedProjectFile(file)) {
      errors.push(`${file.name} is not a supported file type. Upload PDF, DOC, DOCX, or TXT.`);
      continue;
    }
    if (file.size > PROJECT_MAX_FILE_BYTES) {
      errors.push(`${file.name} exceeds the ${Math.floor(PROJECT_MAX_FILE_BYTES / (1024 * 1024))}MB limit.`);
      continue;
    }
    if (file.size === 0) {
      errors.push(`${file.name} is empty.`);
      continue;
    }
    const identity = fileIdentity(file);
    if (seen.has(identity)) {
      errors.push(`${file.name} is already selected.`);
      continue;
    }
    if (existing.length + accepted.length >= PROJECT_MAX_DOCUMENTS) {
      errors.push(`You can upload at most ${PROJECT_MAX_DOCUMENTS} documents.`);
      break;
    }
    seen.add(identity);
    accepted.push({
      id: `${identity}-${crypto.randomUUID()}`,
      file,
    });
  }

  return { accepted, errors };
}
