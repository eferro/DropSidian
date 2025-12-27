import { useState } from "react";
import { removeExtension } from "../lib/path-utils";

interface UseNoteEditorOptions {
  isNewNote: boolean;
  startInEditMode: boolean;
  content: string | null;
  filePath: string | null;
}

interface UseNoteEditorResult {
  editContent: string;
  editTitle: string;
  isEditing: boolean;
  setEditContent: React.Dispatch<React.SetStateAction<string>>;
  setEditTitle: (title: string) => void;
  setIsEditing: (editing: boolean) => void;
  startEdit: () => void;
  cancelEdit: () => void;
}

export function useNoteEditor({
  isNewNote,
  startInEditMode,
  content,
  filePath,
}: UseNoteEditorOptions): UseNoteEditorResult {
  const [editContent, setEditContent] = useState<string>("");
  const [editTitle, setEditTitle] = useState<string>("");
  const [isEditing, setIsEditing] = useState(isNewNote || startInEditMode);

  const startEdit = () => {
    setEditContent(content ?? "");
    const currentFileName = filePath ? filePath.split("/").pop() ?? "" : "";
    setEditTitle(removeExtension(currentFileName));
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setEditContent(content ?? "");
    setIsEditing(false);
  };

  return {
    editContent,
    editTitle,
    isEditing,
    setEditContent,
    setEditTitle,
    setIsEditing,
    startEdit,
    cancelEdit,
  };
}

