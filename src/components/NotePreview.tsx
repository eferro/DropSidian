import { useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { deleteFile } from "../lib/dropbox-client";
import { useAuth } from "../context/AuthContext";
import { NoteIndex } from "../lib/note-index";
import { removeExtension } from "../lib/path-utils";
import MarkdownWithWikilinks from "./MarkdownWithWikilinks";
import AttachmentUploader from "./AttachmentUploader";
import { usePasteImage } from "../hooks/usePasteImage";
import { useNoteLoader } from "../hooks/useNoteLoader";
import { useNoteEditor } from "../hooks/useNoteEditor";
import { useNoteSave } from "../hooks/useNoteSave";
import styles from "./NotePreview.module.css";

interface NotePreviewProps {
  filePath: string | null;
  onClose: () => void;
  noteIndex?: NoteIndex;
  onNavigateNote?: (path: string) => void;
  vaultPath?: string;
  inboxPath?: string;
  onContentLoaded?: (path: string, content: string) => void;
  startInEditMode?: boolean;
  onDelete?: () => void;
  onCreateNote?: (path: string) => void;
  onRename?: (newPath: string) => void;
}

function NotePreview({
  filePath,
  onClose,
  noteIndex,
  onNavigateNote,
  vaultPath,
  inboxPath,
  onContentLoaded,
  startInEditMode = false,
  onDelete,
  onCreateNote,
  onRename,
}: NotePreviewProps) {
  const { accessToken } = useAuth();
  const isNewNote = filePath === null;

  const {
    content,
    rev,
    loading,
    error: loadError,
    setContent,
    setRev,
  } = useNoteLoader({
    accessToken,
    filePath,
    onContentLoaded,
  });

  const {
    editContent,
    editTitle,
    isEditing,
    setEditContent,
    setEditTitle,
    setIsEditing,
    startEdit,
    cancelEdit,
  } = useNoteEditor({
    isNewNote,
    startInEditMode,
    content,
    filePath,
  });

  const {
    saving,
    error,
    save,
    clearError,
  } = useNoteSave({
    accessToken,
    filePath,
    isNewNote,
    rev,
    vaultPath,
    inboxPath,
  });

  const handleSave = useCallback(async () => {
    await save({
      editContent,
      editTitle,
      onSuccess: (newContent, newRev) => {
        setContent(newContent);
        if (newRev) setRev(newRev);
        setIsEditing(false);
      },
      onCreateNote,
      onRename,
    });
  }, [save, editContent, editTitle, setContent, setRev, setIsEditing, onCreateNote, onRename]);

  const handleCancelEdit = () => {
    if (isNewNote) {
      onClose();
      return;
    }
    cancelEdit();
    clearError();
  };

  const handleImagePasted = useCallback((filename: string) => {
    setEditContent((prev) => `${prev}\n![[${filename}]]`);
  }, [setEditContent]);

  const currentNotePathForUpload =
    filePath ||
    (vaultPath && inboxPath ? `${vaultPath}/${inboxPath}/temp.md` : "");

  const { handlePaste, uploading: uploadingPastedImage } = usePasteImage({
    accessToken: accessToken ?? "",
    currentNotePath: currentNotePathForUpload,
    onImagePasted: handleImagePasted,
  });

  const handleBackdropClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        onClose();
      }
    },
    [onClose],
  );

  const handleDelete = useCallback(async () => {
    if (!filePath) return;
    const confirmed = window.confirm(
      "Are you sure you want to delete this note? This action cannot be undone.",
    );
    if (confirmed && accessToken) {
      await deleteFile(accessToken, filePath);
      if (onDelete) {
        onDelete();
      }
      onClose();
    }
  }, [accessToken, filePath, onClose, onDelete]);

  if (loading) {
    return (
      <div className={styles.modalBackdrop} onClick={handleBackdropClick}>
        <div className={styles.loadingContainer}>
          <div className={styles.spinner} />
          Loading note...
        </div>
      </div>
    );
  }

  if (loadError && !isEditing) {
    return (
      <div className={styles.modalBackdrop} onClick={handleBackdropClick}>
        <div className={styles.errorContainer}>
          <p className={styles.errorText}>Error: {loadError}</p>
          <button
            type="button"
            className={styles.errorCloseButton}
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const fileName = isNewNote
    ? "New Note"
    : (filePath.split("/").pop() ?? filePath);

  return (
    <div className={styles.modalBackdrop} onClick={handleBackdropClick}>
      <div className={styles.container}>
        <div className={styles.contentWrapper}>
          <div className={styles.header}>
            {isEditing && !isNewNote ? (
              <input
                type="text"
                className={styles.titleInput}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Note title"
              />
            ) : (
              <h2 className={styles.title}>
                {isNewNote ? "New Note" : removeExtension(fileName)}
              </h2>
            )}
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.closeButton}
                onClick={onClose}
              >
                ✕ Close
              </button>
              {!isEditing ? (
                <>
                  {!isNewNote && (
                    <button
                      type="button"
                      className={styles.deleteButton}
                      onClick={handleDelete}
                    >
                      🗑 Delete
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.editButton}
                    onClick={startEdit}
                  >
                    ✎ Edit
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={handleCancelEdit}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.saveButton}
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "✓ Save"}
                  </button>
                </>
              )}
            </div>
          </div>
          {error && <p className={styles.errorMessage}>{error}</p>}
          {isEditing ? (
            <>
              {accessToken && currentNotePathForUpload && (
                <AttachmentUploader
                  currentNotePath={currentNotePathForUpload}
                  accessToken={accessToken}
                  onUploadComplete={handleImagePasted}
                />
              )}
              <div className={styles.editorContainer}>
                <textarea
                  className={styles.editor}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  onPaste={handlePaste}
                />
                {uploadingPastedImage && (
                  <div className={styles.uploadingOverlay}>
                    Uploading image...
                  </div>
                )}
              </div>
            </>
          ) : (
            <article className={styles.article}>
              {noteIndex && onNavigateNote ? (
                <MarkdownWithWikilinks
                  content={content ?? ""}
                  noteIndex={noteIndex}
                  onNavigate={onNavigateNote}
                  accessToken={accessToken ?? undefined}
                  currentPath={filePath ?? undefined}
                  vaultPath={vaultPath}
                />
              ) : (
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                  {content ?? ""}
                </ReactMarkdown>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}

export default NotePreview;
