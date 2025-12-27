import { useState, useCallback } from "react";
import { updateFile, uploadFile, moveFile } from "../lib/dropbox-client";
import { generateFilename } from "../lib/filename-utils";
import { removeExtension } from "../lib/path-utils";

interface UseNoteSaveOptions {
  accessToken: string | null;
  filePath: string | null;
  isNewNote: boolean;
  rev: string | null;
  vaultPath?: string;
  inboxPath?: string;
}

interface SaveParams {
  editContent: string;
  editTitle: string;
  onSuccess: (newContent: string, newRev?: string, newPath?: string) => void;
  onCreateNote?: (path: string) => void;
  onRename?: (newPath: string) => void;
}

interface UseNoteSaveResult {
  saving: boolean;
  error: string | null;
  save: (params: SaveParams) => Promise<void>;
  clearError: () => void;
}

export function useNoteSave({
  accessToken,
  filePath,
  isNewNote,
  rev,
  vaultPath,
  inboxPath,
}: UseNoteSaveOptions): UseNoteSaveResult {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(
    async ({
      editContent,
      editTitle,
      onSuccess,
      onCreateNote,
      onRename,
    }: SaveParams) => {
      if (!accessToken) return;

      setSaving(true);
      setError(null);

      try {
        if (isNewNote) {
          if (!vaultPath || !inboxPath) {
            setError("Vault path and inbox path are required to create a note");
            setSaving(false);
            return;
          }

          const lines = editContent.split("\n");
          const title = lines[0]?.startsWith("# ") ? lines[0].slice(2) : "";
          const body = title ? lines.slice(1).join("\n").trim() : editContent;

          const noteName = generateFilename(title, body);
          const noteFullPath = `${vaultPath}/${inboxPath}/${noteName}.md`;
          const content = title.trim() ? `# ${title}\n\n${body}` : body;

          await uploadFile(accessToken, noteFullPath, content);
          onSuccess(content);
          if (onCreateNote) {
            onCreateNote(noteFullPath);
          }
        } else {
          if (!rev || !filePath) return;

          const currentFileName = filePath.split("/").pop() ?? "";
          const currentTitle = removeExtension(currentFileName);
          const titleChanged = editTitle !== currentTitle;

          let currentPath = filePath;
          const currentRev = rev;

          if (titleChanged && editTitle.trim()) {
            const directory = filePath.substring(0, filePath.lastIndexOf("/"));
            const newPath = `${directory}/${editTitle}.md`;
            const moveResult = await moveFile(accessToken, filePath, newPath);
            currentPath = moveResult.path_display;
            if (onRename) {
              onRename(currentPath);
            }
          }

          const result = await updateFile(
            accessToken,
            currentPath,
            editContent,
            currentRev,
          );
          onSuccess(editContent, result.rev, currentPath);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes("Conflict")) {
          setError("Conflict: The file was modified elsewhere. Please reload.");
        } else {
          setError(err instanceof Error ? err.message : "Failed to save");
        }
      } finally {
        setSaving(false);
      }
    },
    [accessToken, filePath, isNewNote, rev, vaultPath, inboxPath],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { saving, error, save, clearError };
}

