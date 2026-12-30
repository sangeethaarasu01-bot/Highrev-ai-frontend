"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp, Check, ChevronDown, ChevronRight, Ellipsis, Loader2, Sparkles } from "lucide-react";
import { ActionMenu, ErrorAlert } from "@/components/projects/project-ui";
import { Markdown } from "@/components/projects/story-workspace/markdown";
import { Button } from "@/components/ui/button";
import { useClearChat, useSendChatMessage } from "@/hooks/use-story-workspace";
import type { ChatMessage, StoryRef, StoryWorkspace, WorkspaceSection } from "@/lib/api/story-workspace";

export type Todo = { label: string; done: boolean };

const COPY: Record<WorkspaceSection, { noun: string; applied: string; suggestions: string[] }> = {
  design: {
    noun: "solution design",
    applied: "Solution design updated",
    suggestions: ["Explain this design simply", "What are the main risks?", "How will this be secured?"],
  },
  code: {
    noun: "development output",
    applied: "Development output updated",
    suggestions: ["Explain the open file", "Review this code for bugs", "Are governor limits handled?"],
  },
  records: {
    noun: "data records",
    applied: "Data records updated",
    suggestions: ["Why are these records needed?", "Add two more records", "In what order should I load them?"],
  },
  tests: {
    noun: "test scenarios",
    applied: "Test scenarios updated",
    suggestions: ["Why did a test fail?", "Add a negative test scenario", "Which criteria are not covered?"],
  },
};

export function AssistantPanel({
  storyRef,
  section,
  workspace,
  intro,
  todos,
  event,
  locked,
  canEdit,
  artifactId,
  status,
  timeline,
  footer,
  placeholder,
}: {
  storyRef: StoryRef;
  section: WorkspaceSection;
  workspace: StoryWorkspace;
  intro: string;
  todos?: Todo[];
  event?: { text: string; at?: string };
  locked?: { text: string; label: string; pending?: boolean; onUnlock: () => void };
  canEdit: boolean;
  artifactId?: string;
  status?: string;
  /** Extra entries merged into the conversation by time, oldest first. */
  timeline?: Array<{ id: string; at: string; content: ReactNode }>;
  footer?: ReactNode;
  placeholder?: string;
}) {
  const send = useSendChatMessage(storyRef);
  const clear = useClearChat(storyRef);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [showTodos, setShowTodos] = useState(false);
  const [lastSent, setLastSent] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const copy = COPY[section];
  const messages = workspace.chats[section];
  const task = workspace.tasks[section];
  const running = task?.status === "processing";
  const thinking = send.isPending || (running && task.kind === "chat");
  // Only surface failures from requests made or awaited while this panel is open.
  const [staleTaskId] = useState(() => (task?.status === "failed" ? task.id : undefined));
  const failure =
    task?.kind === "chat" && task.status === "failed" && task.id !== staleTaskId
      ? task.errorMessage
      : undefined;
  const pending = send.isPending ? send.variables.message : undefined;
  const showInput = !locked || asking;
  const lastEntry = timeline?.at(-1)?.id;

  useEffect(() => {
    const element = scroller.current;
    if (element && (messages.length > 0 || thinking || failure || lastEntry)) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages.length, thinking, failure, lastEntry]);

  function submit(value: string) {
    const message = value.trim();
    if (!message || running || send.isPending) return;
    setLastSent(message);
    setDraft("");
    send.mutate({ section, message, artifactId }, { onError: () => setDraft(message) });
  }

  const bubble = (content: string, author?: string, key?: string) => (
    <div key={key} className="ml-8 self-end rounded-xl rounded-br-sm bg-teal-50 px-3 py-2">
      {author ? <p className="mb-0.5 text-xs font-medium text-teal-800">{author}</p> : null}
      <p className="text-sm leading-6 break-words whitespace-pre-wrap text-zinc-800">{content}</p>
    </div>
  );
  const beforeEvent = (createdAt: string) => Boolean(event?.at && createdAt < event.at);
  const renderMessages = (list: ChatMessage[]) =>
    list.map((message) =>
      message.role === "user" ? (
        bubble(message.content, message.author, message.id)
      ) : (
        <div key={message.id} className="space-y-2">
          <Markdown source={message.content} compact />
          {message.applied ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-teal-700">
              <Check className="size-3.5" aria-hidden />
              {copy.applied}
            </p>
          ) : null}
        </div>
      ),
    );

  return (
    <aside
      aria-label="AI assistant"
      className="flex h-[32rem] shrink-0 flex-col border-t border-zinc-200 bg-white lg:h-auto lg:w-80 lg:border-t-0 lg:border-l 2xl:w-96"
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-zinc-100 px-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-zinc-900">
          <Sparkles className="size-4 text-teal-600" aria-hidden />
          AI Assistant
        </h2>
        {messages.length > 0 ? (
          <ActionMenu
            label="Assistant actions"
            icon={<Ellipsis />}
            items={[
              { label: "Clear conversation", disabled: running, onSelect: () => clear.mutate(section) },
            ]}
          />
        ) : null}
      </div>

      <div
        ref={scroller}
        role="log"
        aria-label="Conversation"
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4"
      >
        <Markdown source={intro} compact />
        {status ? (
          <p className="flex items-center gap-2 text-sm text-zinc-600">
            <span className="flex size-6 items-center justify-center rounded-full border border-teal-200 bg-teal-50">
              <Check className="size-3.5 text-teal-600" aria-hidden />
            </span>
            {status}
          </p>
        ) : null}

        {todos && todos.length > 0 ? (
          <div className="shrink-0 rounded-lg border border-zinc-200">
            <button
              type="button"
              aria-expanded={showTodos}
              onClick={() => setShowTodos((value) => !value)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-zinc-700"
            >
              {showTodos ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
              To-do list ({todos.filter((todo) => todo.done).length}/{todos.length})
            </button>
            {showTodos ? (
              <ul className="space-y-2 border-t border-zinc-100 px-3 py-2.5">
                {todos.map((todo, index) => (
                  <li key={index} className="flex gap-2 text-xs leading-5 text-zinc-600">
                    <Check
                      className={`mt-0.5 size-3.5 shrink-0 ${todo.done ? "text-teal-600" : "text-zinc-300"}`}
                      aria-label={todo.done ? "Done" : "Open"}
                    />
                    {todo.label}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {timeline?.length ? (
          [
            ...messages.map((message) => ({ at: message.createdAt, node: renderMessages([message])[0] })),
            ...timeline.map((entry) => ({ at: entry.at, node: <div key={entry.id}>{entry.content}</div> })),
          ]
            .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
            .map((entry) => entry.node)
        ) : (
          <>
            {renderMessages(messages.filter((message) => beforeEvent(message.createdAt)))}
            {event ? <EventLine>{event.text}</EventLine> : null}
            {renderMessages(messages.filter((message) => !beforeEvent(message.createdAt)))}
          </>
        )}
        {pending ? bubble(pending) : null}
        {thinking ? (
          <p role="status" className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="size-4 animate-spin text-teal-600" aria-hidden />
            Thinking…
          </p>
        ) : null}
        {!thinking && (send.error || clear.error || failure) ? (
          <div className="space-y-2">
            <ErrorAlert error={send.error ?? clear.error ?? failure} />
            {failure && lastSent && !send.error ? (
              <Button type="button" variant="outline" size="sm" onClick={() => submit(lastSent)}>
                Try again
              </Button>
            ) : null}
          </div>
        ) : null}

        {messages.length === 0 && !timeline?.length && !thinking && showInput && canEdit ? (
          <div className="mt-auto flex flex-col items-start gap-2">
            {copy.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={running}
                onClick={() => submit(suggestion)}
                className="rounded-full border border-zinc-200 px-3 py-1.5 text-left text-xs text-zinc-700 hover:border-teal-500 hover:text-teal-700 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="shrink-0 space-y-3 border-t border-zinc-100 p-3">
        {footer}
        {locked ? (
          <div className="space-y-2.5 px-2 pt-1 text-center">
            <p className="text-xs leading-5 text-zinc-500">{locked.text}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" variant="outline" disabled={locked.pending} onClick={locked.onUnlock}>
                {locked.label}
              </Button>
              {!asking ? (
                <Button type="button" variant="ghost" className="text-zinc-500" onClick={() => setAsking(true)}>
                  Ask a question
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
        {showInput ? (
          <form
            className="flex items-end gap-2 rounded-xl border border-zinc-200 bg-white p-2 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/15"
            onSubmit={(e) => {
              e.preventDefault();
              submit(draft);
            }}
          >
            <textarea
              aria-label="Message the assistant"
              rows={2}
              maxLength={4000}
              value={draft}
              autoFocus={asking}
              placeholder={
                canEdit && !locked
                  ? (placeholder ?? `Ask about or change the ${copy.noun}…`)
                  : `Ask about the ${copy.noun}…`
              }
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit(draft);
                }
              }}
              className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-1 text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              className="bg-teal-600 text-white hover:bg-teal-700"
              disabled={!draft.trim() || running || send.isPending}
            >
              <ArrowUp />
            </Button>
          </form>
        ) : null}
      </div>
    </aside>
  );
}

function EventLine({ children }: { children: ReactNode }) {
  return <p className="rounded bg-zinc-100 px-3 py-2 text-center text-xs text-zinc-500">{children}</p>;
}
