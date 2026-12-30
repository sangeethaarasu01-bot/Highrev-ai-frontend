import type { ReactNode } from "react";
import { fireEvent, screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { ProjectDocumentUpload } from "@/components/projects/project-document-upload";
import type { SelectedProjectFile } from "@/lib/project-files";

function UploadHarness({ initialFiles = [] }: { initialFiles?: SelectedProjectFile[] }) {
  const [files, setFiles] = useState<SelectedProjectFile[]>(initialFiles);
  return (
    <div>
      <label htmlFor="project-documents">Upload Relevant Documents</label>
      <ProjectDocumentUpload files={files} onChange={setFiles} />
    </div>
  );
}

function renderUpload(ui: ReactNode = <UploadHarness />) {
  return render(ui);
}

describe("ProjectDocumentUpload", () => {
  beforeEach(() => {
    cleanup();
  });

  it("shows an empty state", () => {
    renderUpload();
    expect(screen.getByText(/no documents selected yet/i)).toBeInTheDocument();
  });

  it("rejects unsupported file types", () => {
    renderUpload();
    const dropzone = screen.getByRole("button");
    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [new File(["png"], "logo.png", { type: "image/png" })],
      },
    });
    expect(screen.getByText(/not a supported file type/i)).toBeInTheDocument();
    expect(screen.getByText(/no documents selected yet/i)).toBeInTheDocument();
  });

  it("accepts multiple documents and can remove one", async () => {
    const user = userEvent.setup();
    renderUpload();
    const input = screen.getByLabelText(/upload relevant documents/i);
    await user.upload(input, [
      new File(["pdf"], "brief.pdf", { type: "application/pdf" }),
      new File(["txt"], "notes.txt", { type: "text/plain" }),
    ]);

    expect(screen.getByText("brief.pdf")).toBeInTheDocument();
    expect(screen.getByText("notes.txt")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /remove brief.pdf/i }));
    expect(screen.queryByText("brief.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("notes.txt")).toBeInTheDocument();
  });

  it("prevents selecting the same file twice", async () => {
    const user = userEvent.setup();
    const duplicate = new File(["same"], "notes.txt", { type: "text/plain" });
    renderUpload();
    const input = screen.getByLabelText(/upload relevant documents/i);
    await user.upload(input, duplicate);
    await user.upload(input, duplicate);
    expect(screen.getAllByText("notes.txt")).toHaveLength(1);
    expect(screen.getByText(/already selected/i)).toBeInTheDocument();
  });
});
