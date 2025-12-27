import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useNoteEditor } from "./useNoteEditor";

describe("useNoteEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts in view mode when not a new note", () => {
    const { result } = renderHook(() =>
      useNoteEditor({
        isNewNote: false,
        startInEditMode: false,
        content: "# Hello",
        filePath: "/vault/note.md",
      }),
    );

    expect(result.current.isEditing).toBe(false);
    expect(result.current.editContent).toBe("");
    expect(result.current.editTitle).toBe("");
  });

  it("starts in edit mode when creating a new note", () => {
    const { result } = renderHook(() =>
      useNoteEditor({
        isNewNote: true,
        startInEditMode: false,
        content: null,
        filePath: null,
      }),
    );

    expect(result.current.isEditing).toBe(true);
  });

  it("enters edit mode and populates content when startEdit is called", () => {
    const { result } = renderHook(() =>
      useNoteEditor({
        isNewNote: false,
        startInEditMode: false,
        content: "# Hello",
        filePath: "/vault/my-note.md",
      }),
    );

    act(() => {
      result.current.startEdit();
    });

    expect(result.current.isEditing).toBe(true);
    expect(result.current.editContent).toBe("# Hello");
    expect(result.current.editTitle).toBe("my-note");
  });

  it("exits edit mode and resets content when cancelEdit is called", () => {
    const { result } = renderHook(() =>
      useNoteEditor({
        isNewNote: false,
        startInEditMode: false,
        content: "# Original",
        filePath: "/vault/note.md",
      }),
    );

    act(() => {
      result.current.startEdit();
      result.current.setEditContent("# Modified");
    });

    expect(result.current.editContent).toBe("# Modified");

    act(() => {
      result.current.cancelEdit();
    });

    expect(result.current.isEditing).toBe(false);
    expect(result.current.editContent).toBe("# Original");
  });

  it("starts in edit mode when startInEditMode is true", () => {
    const { result } = renderHook(() =>
      useNoteEditor({
        isNewNote: false,
        startInEditMode: true,
        content: "# Hello",
        filePath: "/vault/note.md",
      }),
    );

    expect(result.current.isEditing).toBe(true);
  });
});

