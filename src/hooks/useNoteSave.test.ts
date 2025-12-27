import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useNoteSave } from "./useNoteSave";

vi.mock("../lib/dropbox-client", () => ({
  updateFile: vi.fn(),
  uploadFile: vi.fn(),
  moveFile: vi.fn(),
}));

vi.mock("../lib/filename-utils", () => ({
  generateFilename: vi.fn((title: string) => title || "Untitled"),
}));

import { updateFile, uploadFile, moveFile } from "../lib/dropbox-client";

describe("useNoteSave", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns saving false initially", () => {
    const { result } = renderHook(() =>
      useNoteSave({
        accessToken: "test-token",
        filePath: "/vault/note.md",
        isNewNote: false,
        rev: "rev-1",
        vaultPath: "/vault",
        inboxPath: "Inbox",
      }),
    );

    expect(result.current.saving).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("saves existing note and calls onSuccess", async () => {
    vi.mocked(updateFile).mockResolvedValue({
      name: "note.md",
      path_display: "/vault/note.md",
      rev: "rev-2",
    });
    const onSuccess = vi.fn();

    const { result } = renderHook(() =>
      useNoteSave({
        accessToken: "test-token",
        filePath: "/vault/note.md",
        isNewNote: false,
        rev: "rev-1",
        vaultPath: "/vault",
        inboxPath: "Inbox",
      }),
    );

    await act(async () => {
      await result.current.save({
        editContent: "# Updated",
        editTitle: "note",
        onSuccess,
      });
    });

    expect(updateFile).toHaveBeenCalledWith(
      "test-token",
      "/vault/note.md",
      "# Updated",
      "rev-1",
    );
    expect(onSuccess).toHaveBeenCalledWith("# Updated", "rev-2", "/vault/note.md");
    expect(result.current.saving).toBe(false);
  });

  it("creates new note and calls onCreateNote", async () => {
    vi.mocked(uploadFile).mockResolvedValue({
      name: "My Note.md",
      path_display: "/vault/Inbox/My Note.md",
      path_lower: "/vault/inbox/my note.md",
      id: "id:123",
    });
    const onSuccess = vi.fn();
    const onCreateNote = vi.fn();

    const { result } = renderHook(() =>
      useNoteSave({
        accessToken: "test-token",
        filePath: null,
        isNewNote: true,
        rev: null,
        vaultPath: "/vault",
        inboxPath: "Inbox",
      }),
    );

    await act(async () => {
      await result.current.save({
        editContent: "# My Note\n\nContent here",
        editTitle: "",
        onSuccess,
        onCreateNote,
      });
    });

    expect(uploadFile).toHaveBeenCalledWith(
      "test-token",
      "/vault/Inbox/My Note.md",
      "# My Note\n\nContent here",
    );
    expect(onSuccess).toHaveBeenCalled();
    expect(onCreateNote).toHaveBeenCalledWith("/vault/Inbox/My Note.md");
  });

  it("renames file when title changes", async () => {
    vi.mocked(moveFile).mockResolvedValue({
      name: "new-title.md",
      path_display: "/vault/new-title.md",
      path_lower: "/vault/new-title.md",
      id: "id:123",
    });
    vi.mocked(updateFile).mockResolvedValue({
      name: "new-title.md",
      path_display: "/vault/new-title.md",
      rev: "rev-2",
    });
    const onSuccess = vi.fn();
    const onRename = vi.fn();

    const { result } = renderHook(() =>
      useNoteSave({
        accessToken: "test-token",
        filePath: "/vault/old-title.md",
        isNewNote: false,
        rev: "rev-1",
        vaultPath: "/vault",
        inboxPath: "Inbox",
      }),
    );

    await act(async () => {
      await result.current.save({
        editContent: "# Content",
        editTitle: "new-title",
        onSuccess,
        onRename,
      });
    });

    expect(moveFile).toHaveBeenCalledWith(
      "test-token",
      "/vault/old-title.md",
      "/vault/new-title.md",
    );
    expect(onRename).toHaveBeenCalledWith("/vault/new-title.md");
  });

  it("sets conflict error when save fails with conflict", async () => {
    vi.mocked(updateFile).mockRejectedValue(
      new Error("Conflict: file was modified"),
    );
    const onSuccess = vi.fn();

    const { result } = renderHook(() =>
      useNoteSave({
        accessToken: "test-token",
        filePath: "/vault/note.md",
        isNewNote: false,
        rev: "rev-1",
        vaultPath: "/vault",
        inboxPath: "Inbox",
      }),
    );

    await act(async () => {
      await result.current.save({
        editContent: "# Content",
        editTitle: "note",
        onSuccess,
      });
    });

    expect(result.current.error).toContain("Conflict");
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

