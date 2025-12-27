import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useNoteLoader } from "./useNoteLoader";

vi.mock("../lib/dropbox-client", () => ({
  downloadFileWithMetadata: vi.fn(),
}));

import { downloadFileWithMetadata } from "../lib/dropbox-client";

describe("useNoteLoader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns loading true initially when filePath is provided", () => {
    vi.mocked(downloadFileWithMetadata).mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() =>
      useNoteLoader({
        accessToken: "test-token",
        filePath: "/vault/note.md",
      }),
    );

    expect(result.current.loading).toBe(true);
    expect(result.current.content).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("loads content and rev on success", async () => {
    vi.mocked(downloadFileWithMetadata).mockResolvedValue({
      content: "# Hello",
      rev: "rev-123",
      name: "note.md",
      path_display: "/vault/note.md",
    });

    const { result } = renderHook(() =>
      useNoteLoader({
        accessToken: "test-token",
        filePath: "/vault/note.md",
      }),
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.content).toBe("# Hello");
    expect(result.current.rev).toBe("rev-123");
    expect(result.current.error).toBeNull();
  });

  it("sets error on failure", async () => {
    vi.mocked(downloadFileWithMetadata).mockRejectedValue(
      new Error("Download failed"),
    );

    const { result } = renderHook(() =>
      useNoteLoader({
        accessToken: "test-token",
        filePath: "/vault/note.md",
      }),
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe("Download failed");
    expect(result.current.content).toBeNull();
  });

  it("does not load when accessToken is null", () => {
    const { result } = renderHook(() =>
      useNoteLoader({
        accessToken: null,
        filePath: "/vault/note.md",
      }),
    );

    expect(result.current.loading).toBe(false);
    expect(downloadFileWithMetadata).not.toHaveBeenCalled();
  });

  it("does not load when filePath is null (new note)", () => {
    const { result } = renderHook(() =>
      useNoteLoader({
        accessToken: "test-token",
        filePath: null,
      }),
    );

    expect(result.current.loading).toBe(false);
    expect(downloadFileWithMetadata).not.toHaveBeenCalled();
  });

  it("calls onContentLoaded when content is loaded", async () => {
    vi.mocked(downloadFileWithMetadata).mockResolvedValue({
      content: "# Hello",
      rev: "rev-123",
      name: "note.md",
      path_display: "/vault/note.md",
    });
    const onContentLoaded = vi.fn();

    const { result } = renderHook(() =>
      useNoteLoader({
        accessToken: "test-token",
        filePath: "/vault/note.md",
        onContentLoaded,
      }),
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(onContentLoaded).toHaveBeenCalledWith("/vault/note.md", "# Hello");
  });
});

