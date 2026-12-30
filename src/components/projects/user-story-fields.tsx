"use client";

import { useId } from "react";
import { Field, fieldClass, TextArea } from "@/components/projects/project-ui";
import { Input } from "@/components/ui/input";
import type { UserStoryInput } from "@/lib/api/project-analysis";
import type { PublicUserStory, UserStoryPriority } from "@/lib/api/types";
import { splitLines } from "@/lib/user-stories";

export type UserStoryDraft = Omit<UserStoryInput, "acceptanceCriteria"> & {
  acceptanceCriteria: string;
};

const PRIORITIES: UserStoryPriority[] = ["Critical", "High", "Medium", "Low"];

export function toStoryDraft(story?: PublicUserStory, feature = ""): UserStoryDraft {
  return {
    feature: story ? feature : "",
    title: story?.title ?? "",
    description: story?.description ?? "",
    userRole: story?.userRole ?? "",
    statement: story?.statement ?? "",
    acceptanceCriteria: story?.acceptanceCriteria.join("\n") ?? "",
    priority: story?.priority ?? "Medium",
  };
}

export function toStoryInput(draft: UserStoryDraft): UserStoryInput {
  return {
    feature: draft.feature.trim(),
    title: draft.title.trim(),
    description: draft.description.trim(),
    userRole: draft.userRole.trim(),
    statement: draft.statement.trim(),
    acceptanceCriteria: splitLines(draft.acceptanceCriteria),
    priority: draft.priority,
  };
}

export function validateStory(input: UserStoryInput) {
  if (!input.title) return "Enter a title.";
  if (!input.userRole) return "Enter a user role.";
  if (!input.statement) return "Enter the user story statement.";
  if (!input.description) return "Enter a description.";
  if (input.acceptanceCriteria.length === 0) return "Add at least one acceptance criterion.";
  if (input.acceptanceCriteria.length > 20) return "Use 20 acceptance criteria or fewer.";
  if (input.acceptanceCriteria.some((item) => item.length > 2000)) {
    return "Each acceptance criterion must be 2000 characters or fewer.";
  }
  return null;
}

export function UserStoryFields({
  draft,
  onChange,
  features = [],
}: {
  draft: UserStoryDraft;
  onChange: (draft: UserStoryDraft) => void;
  features?: string[];
}) {
  const id = useId();
  const bind = (key: keyof UserStoryDraft) => ({
    id: `${id}-${key}`,
    value: draft[key],
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...draft, [key]: event.target.value }),
  });
  const inputClass = "border-zinc-200 bg-white text-zinc-900";

  return (
    <div className="space-y-4">
      <Field id={`${id}-title`} label="Title">
        <Input {...bind("title")} maxLength={500} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${id}-feature`} label="Feature">
          <Input
            {...bind("feature")}
            maxLength={200}
            list={`${id}-features`}
            placeholder="e.g. Terminal Validation"
            className={inputClass}
          />
          <datalist id={`${id}-features`}>
            {features.map((feature) => (
              <option key={feature} value={feature} />
            ))}
          </datalist>
        </Field>
        <Field id={`${id}-priority`} label="Priority">
          <select {...bind("priority")} className={`${fieldClass} h-9 py-1`}>
            {PRIORITIES.map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field id={`${id}-userRole`} label="User role">
        <Input {...bind("userRole")} maxLength={200} className={inputClass} />
      </Field>
      <Field id={`${id}-statement`} label="User story statement">
        <TextArea
          {...bind("statement")}
          rows={3}
          maxLength={2000}
          placeholder="As a [user role], I want [functionality], so that [benefit]."
        />
      </Field>
      <Field id={`${id}-description`} label="Description">
        <TextArea {...bind("description")} rows={4} maxLength={8000} />
      </Field>
      <Field id={`${id}-acceptanceCriteria`} label="Acceptance criteria (one per line)">
        <TextArea {...bind("acceptanceCriteria")} rows={5} />
      </Field>
    </div>
  );
}
