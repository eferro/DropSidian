import { useEffect, useState } from "react";
import { downloadFileWithMetadata } from "../lib/dropbox-client";

interface UseNoteLoaderOptions {
  accessToken: string | null;
  filePath: string | null;
  onContentLoaded?: (path: string, content: string) => void;
}

interface UseNoteLoaderResult {
  content: string | null;
  rev: string | null;
  loading: boolean;
  error: string | null;
  setContent: (content: string) => void;
  setRev: (rev: string) => void;
}

export function useNoteLoader({
  accessToken,
  filePath,
  onContentLoaded,
}: UseNoteLoaderOptions): UseNoteLoaderResult {
  const isNewNote = filePath === null;
  const [content, setContent] = useState<string | null>(null);
  const [rev, setRev] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isNewNote);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !filePath || isNewNote) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    downloadFileWithMetadata(accessToken, filePath)
      .then((result) => {
        setContent(result.content);
        setRev(result.rev);
        setLoading(false);
        if (onContentLoaded) {
          onContentLoaded(filePath, result.content);
        }
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [accessToken, filePath, onContentLoaded, isNewNote]);

  return { content, rev, loading, error, setContent, setRev };
}

