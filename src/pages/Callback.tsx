import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  exchangeCodeForTokens,
  getStoredCodeVerifier,
  validateOAuthState,
  clearOAuthState,
  getStoredOAuthState,
} from "../lib/dropbox-auth";
import { useAuth } from "../context/AuthContext";

const OAUTH_COMPLETE_KEY = "dropsidian_oauth_complete";
const OAUTH_RESPONSE_KEY = "dropsidian_oauth_response";

interface OAuthResponse {
  code: string | null;
  state: string | null;
  error: string | null;
  errorDescription: string | null;
}

function getOAuthParams(searchParams: URLSearchParams): OAuthResponse {
  // First try to get from sessionStorage (set by main.tsx before React loaded)
  const storedResponse = sessionStorage.getItem(OAUTH_RESPONSE_KEY);
  if (storedResponse) {
    sessionStorage.removeItem(OAUTH_RESPONSE_KEY); // Clean up after reading
    try {
      return JSON.parse(storedResponse);
    } catch {
      // Fall through to URL params
    }
  }
  
  // Fallback to URL params (for direct navigation to /#/callback?...)
  return {
    code: searchParams.get("code"),
    state: searchParams.get("state"),
    error: searchParams.get("error"),
    errorDescription: searchParams.get("error_description"),
  };
}

function Callback() {
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(true);
  const navigate = useNavigate();
  const { setTokens } = useAuth();
  const isExchangingRef = useRef(false);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    if (hasRedirectedRef.current) return;

    const storedState = getStoredOAuthState();
    const storedVerifier = getStoredCodeVerifier();
    const completeFlag = sessionStorage.getItem(OAUTH_COMPLETE_KEY);

    if (completeFlag === "true") {
      hasRedirectedRef.current = true;
      window.location.replace(import.meta.env.BASE_URL);
      return;
    }

    if (!storedState && !storedVerifier) {
      hasRedirectedRef.current = true;
      navigate("/", { replace: true });
      return;
    }

    if (isExchangingRef.current) return;

    const oauthParams = getOAuthParams(searchParams);
    const { code, state, error: oauthError, errorDescription } = oauthParams;

    if (oauthError) {
      setError(`OAuth error: ${oauthError} - ${errorDescription}`);
      setIsProcessing(false);
      return;
    }

    if (!code) {
      setError("No authorization code received");
      setIsProcessing(false);
      return;
    }

    if (!state || !validateOAuthState(state)) {
      setError("Invalid state parameter - possible CSRF attack");
      setIsProcessing(false);
      return;
    }

    if (!storedVerifier) {
      setError("No code verifier found - please try connecting again");
      setIsProcessing(false);
      return;
    }

    isExchangingRef.current = true;

    exchangeCodeForTokens(code)
      .then(async (tokens) => {
        sessionStorage.setItem(OAUTH_COMPLETE_KEY, "true");
        clearOAuthState();
        await setTokens(tokens.access_token, tokens.refresh_token, tokens.account_id);
        hasRedirectedRef.current = true;
        window.location.replace(import.meta.env.BASE_URL);
      })
      .catch((err) => {
        sessionStorage.removeItem(OAUTH_COMPLETE_KEY);
        setError(err.message);
        setIsProcessing(false);
      })
      .finally(() => {
        isExchangingRef.current = false;
      });
  }, [searchParams, setTokens, navigate]);

  if (error) {
    return (
      <main>
        <h1>Authentication Error</h1>
        <p>{error}</p>
        <a href={import.meta.env.BASE_URL}>Go back home</a>
      </main>
    );
  }

  if (!isProcessing && !error) {
    return (
      <main>
        <h1>Authentication Complete</h1>
        <p>Redirecting...</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Processing authentication...</h1>
    </main>
  );
}

export default Callback;
