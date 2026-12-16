"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { getMockUser } from "@/lib/mock/auth";
import {
  createMockTicket,
  ticketCategories,
  ticketDepartments,
  type NewMockTicket,
} from "@/lib/mock/tickets";
import type { TicketPriority } from "@/lib/types/dashboard";

const priorities: TicketPriority[] = ["low", "medium", "high", "urgent"];

export function TicketForm() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [department, setDepartment] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const user = getMockUser();
    if (!user) {
      router.replace("/login");
      return;
    }

    const input: NewMockTicket = {
      subject: subject.trim(),
      description: description.trim(),
      category,
      department,
      priority,
      attachments,
    };
    const result = createMockTicket(input, user.name);
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.push(user.role === "user" ? "/my-tickets" : "/tickets");
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <Link
          href="/tickets"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to tickets
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Create a ticket
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Share the details and the right team will take it from here.
        </p>
      </div>

      <Surface>
        <SurfaceHeader
          title="Ticket details"
          description="Fields marked with * are required. This form saves sample data in your browser only."
        />
        <form className="space-y-5 p-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="subject"
              className="mb-2 block text-sm font-medium"
            >
              Subject <span className="text-destructive">*</span>
            </label>
            <input
              id="subject"
              name="subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              required
              maxLength={140}
              placeholder="Briefly summarize the issue"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="mb-2 block text-sm font-medium"
            >
              Description <span className="text-destructive">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
              minLength={10}
              maxLength={3000}
              rows={6}
              placeholder="Include what happened, when it started, and any steps to reproduce it."
              className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-6 outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">
              {description.length}/3000
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="category"
                className="mb-2 block text-sm font-medium"
              >
                Category <span className="text-destructive">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                required
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="" disabled>
                  Select a category
                </option>
                {ticketCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="department"
                className="mb-2 block text-sm font-medium"
              >
                Department <span className="text-destructive">*</span>
              </label>
              <select
                id="department"
                name="department"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                required
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="" disabled>
                  Select a department
                </option>
                {ticketDepartments.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="priority"
                className="mb-2 block text-sm font-medium"
              >
                Priority <span className="text-destructive">*</span>
              </label>
              <select
                id="priority"
                name="priority"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as TicketPriority)
                }
                required
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {priorities.map((item) => (
                  <option key={item} value={item}>
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="attachments"
              className="mb-2 block text-sm font-medium"
            >
              Attachments
            </label>
            <div className="rounded-lg border border-dashed border-input bg-background p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Paperclip className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <input
                    id="attachments"
                    name="attachments"
                    type="file"
                    multiple
                    onChange={(event) =>
                      setAttachments(
                        Array.from(event.target.files ?? []).map(
                          (file) => file.name,
                        ),
                      )
                    }
                    className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Files are not uploaded; only selected names are kept in the
                    mock ticket.
                  </p>
                </div>
              </div>
              {attachments.length > 0 ? (
                <ul className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                  {attachments.map((file) => (
                    <li key={file} className="truncate">
                      {file}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-border pt-5 sm:flex-row">
            <Link
              href="/tickets"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
            >
              Cancel
            </Link>
            <Button type="submit" className="h-9 px-4">
              Create ticket
            </Button>
          </div>
        </form>
      </Surface>
    </div>
  );
}
