import { describe, expect, it } from "vitest";
import {
  isAllowedProjectFile,
  selectProjectFiles,
  type SelectedProjectFile,
} from "@/lib/project-files";

function makeFile(name: string, type: string, content = "hello"): File {
  return new File([content], name, { type });
}

describe("project file helpers", () => {
  it("allows supported document types", () => {
    expect(isAllowedProjectFile(makeFile("a.pdf", "application/pdf"))).toBe(true);
    expect(isAllowedProjectFile(makeFile("a.doc", "application/msword"))).toBe(true);
    expect(isAllowedProjectFile(makeFile("a.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"))).toBe(true);
    expect(isAllowedProjectFile(makeFile("a.txt", "text/plain"))).toBe(true);
  });

  it("rejects unsupported types", () => {
    expect(isAllowedProjectFile(makeFile("photo.png", "image/png"))).toBe(false);
    expect(isAllowedProjectFile(makeFile("payload.exe", "application/octet-stream"))).toBe(false);
  });

  it("prevents duplicate selection and reports errors", () => {
    const file = makeFile("notes.txt", "text/plain", "same");
    const existing: SelectedProjectFile[] = [{ id: "1", file }];
    const result = selectProjectFiles([file], existing);
    expect(result.accepted).toHaveLength(0);
    expect(result.errors[0]).toMatch(/already selected/i);
  });
});
