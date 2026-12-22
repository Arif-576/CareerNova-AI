"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { Cloud, CloudOff, LoaderCircle } from "lucide-react";
import { auth, googleProvider } from "@/lib/firebase";

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  cloudError: string;
  clearCloudError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutCloud: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  signingIn: false,
  cloudError: "",
  clearCloudError: () => {},
  signInWithGoogle: async () => {},
  signOutCloud: async () => {},
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [cloudError, setCloudError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
      },
      () => {
        setAuthReady(true);
      },
    );
    return unsubscribe;
  }, []);

  async function signInWithGoogle() {
    setSigningIn(true);
    setCloudError("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String((err as { code?: unknown }).code) : "";
      const msg =
        code === "auth/popup-blocked"
          ? "Popup was blocked. Allow popups to enable Cloud Save."
          : code === "auth/popup-closed-by-user"
            ? "Sign-in cancelled before connecting Cloud Save."
            : err instanceof Error
              ? err.message
              : "Could not connect Cloud Save.";
      setCloudError(msg);
    } finally {
      setSigningIn(false);
    }
  }

  async function signOutCloud() {
    try {
      await signOut(auth);
      setCloudError("");
    } catch {
      // Ignore sign-out errors gracefully
    }
  }

  function clearCloudError() {
    setCloudError("");
  }

  return (
    <FirebaseContext.Provider
      value={{ user, authReady, signingIn, cloudError, clearCloudError, signInWithGoogle, signOutCloud }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebaseCloud() {
  return useContext(FirebaseContext);
}

export function CloudSyncButton() {
  const { user, authReady, signingIn, cloudError, clearCloudError, signInWithGoogle, signOutCloud } =
    useFirebaseCloud();

  if (!authReady) return null;

  if (user) {
    return (
      <button
        type="button"
        onClick={() => void signOutCloud()}
        className="show-more-btn"
        title={`Cloud Save active for ${user.email || "your account"}. Click to disconnect.`}
        aria-label="Cloud Save connected"
        style={{ minHeight: 32, padding: "0 10px", fontSize: 12, gap: 5, whiteSpace: "nowrap" }}
      >
        <Cloud size={14} color="var(--emerald, #10b981)" />
        <span>Cloud Saved</span>
      </button>
    );
  }

  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <button
        type="button"
        onClick={() => void signInWithGoogle()}
        disabled={signingIn}
        className="show-more-btn"
        title={cloudError || "Connect Google sign-in to save progress permanently in Cloud Firestore"}
        aria-label="Enable Cloud Save"
        style={{ minHeight: 32, padding: "0 10px", fontSize: 12, gap: 5, whiteSpace: "nowrap" }}
      >
        {signingIn ? <LoaderCircle size={13} className="spin" /> : <CloudOff size={14} />}
        <span>{signingIn ? "Connecting..." : "Cloud Save"}</span>
      </button>
      {cloudError ? (
        <span
          role="alert"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            right: 0,
            zIndex: 50,
            minWidth: 220,
            maxWidth: 280,
            padding: "8px 10px",
            borderRadius: 10,
            fontSize: 11.5,
            lineHeight: 1.35,
            color: "#991b1b",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            boxShadow: "0 8px 20px rgba(15,23,42,0.12)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span>{cloudError}</span>
          <button
            type="button"
            onClick={clearCloudError}
            aria-label="Dismiss Cloud Save error"
            style={{
              border: 0,
              background: "transparent",
              color: "#991b1b",
              fontWeight: 700,
              cursor: "pointer",
              padding: 0,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </span>
      ) : null}
    </span>
  );
}
