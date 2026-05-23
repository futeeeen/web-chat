import React, { useState, useEffect } from "react";
import WelcomeScreen from "./components/WelcomeScreen";
import ChatRoom from "./components/ChatRoom";
import AdminPanelModal from "./components/AdminPanelModal";
import { 
  db, 
  signInWithGoogleAdmin,
  subscribeToAdminStatus
} from "./firebase";
import { Sparkles } from "lucide-react";

export default function App() {
  const [user, setUser] = useState(null);
  const [hasDb, setHasDb] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Check if Firebase database is ready on mount
  useEffect(() => {
    // Force a one-time clean reset of all session caches to migrate from old shared IDs to isolated sessionStorage
    if (!sessionStorage.getItem("aethera_session_v2")) {
      localStorage.removeItem("aethera_guest_id");
      sessionStorage.clear();
      sessionStorage.setItem("aethera_session_v2", "true");
      window.location.reload();
      return;
    }

    if (db) {
      setHasDb(true);
    }

    // Subscribe to Google Auth admin status
    const unsubscribeAdmin = subscribeToAdminStatus((status) => {
      setIsAdmin(status);
    });

    // Load active session from sessionStorage if exists
    try {
      const cachedSession = sessionStorage.getItem("aethera_chat_session");
      if (cachedSession) {
        setUser(JSON.parse(cachedSession));
      }
    } catch (e) {
      console.error("Error reading cached session:", e);
    }

    return () => {
      unsubscribeAdmin();
    };
  }, []);

  const handleRequestConfig = async () => {
    // If already authenticated as admin, open immediately
    if (isAdmin) {
      setIsAdminOpen(true);
      return;
    }

    // Trigger Google Admin Authentication
    try {
      await signInWithGoogleAdmin();
      setIsAdminOpen(true);
    } catch (error) {
      console.error("Admin Auth Error:", error);
      alert(error.message || "登入管理員失敗。");
    }
  };

  const handleJoin = (nickname, avatar) => {
    // Generate a random guest ID for this tab session to distinguish between users (tabs have isolated sessionStorage)
    let guestId = sessionStorage.getItem("aethera_guest_id");
    if (!guestId) {
      guestId = "guest_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
      sessionStorage.setItem("aethera_guest_id", guestId);
    }

    const session = {
      id: guestId,
      nickname,
      avatar
    };

    setUser(session);
    sessionStorage.setItem("aethera_chat_session", JSON.stringify(session));
  };

  const handleLeave = () => {
    setUser(null);
    sessionStorage.removeItem("aethera_chat_session");
  };

  return (
    <div className="main-viewport">
      {/* Background Starry Particle Effect */}
      <div className="space-particles">
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
      </div>

      {user ? (
        <div className="app-container glass-panel-glow">
          <ChatRoom 
            user={user} 
            onLeave={handleLeave} 
          />
        </div>
      ) : (
        <WelcomeScreen 
          onJoin={handleJoin} 
          hasDb={hasDb} 
          onOpenConfig={handleRequestConfig} 
        />
      )}

      {/* Admin Control Panel Modal Overlay */}
      <AdminPanelModal 
        isOpen={isAdminOpen} 
        onClose={() => setIsAdminOpen(false)} 
      />

      <style>{`
        .main-viewport {
          width: 100vw;
          height: 100vh;
          height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow-y: auto;
          padding: 20px;
        }

        @media (max-width: 768px) {
          .main-viewport {
            padding: 0;
          }
        }

        /* Starry space particle effect animations */
        .space-particles {
          position: absolute;
          width: 100%;
          height: 100%;
          top: 0;
          left: 0;
          pointer-events: none;
          z-index: 1;
        }

        .particle {
          position: absolute;
          width: 2px;
          height: 2px;
          background: white;
          border-radius: 50%;
          opacity: 0;
          animation: particle-twinkle 6s infinite ease-in-out;
        }

        .particle:nth-child(1) { top: 15%; left: 25%; animation-delay: 0s; }
        .particle:nth-child(2) { top: 45%; left: 80%; animation-delay: 2s; width: 3px; height: 3px; }
        .particle:nth-child(3) { top: 75%; left: 40%; animation-delay: 4s; }

        @keyframes particle-twinkle {
          0%, 100% { opacity: 0; transform: scale(0.8); }
          50% { opacity: 0.7; transform: scale(1.3); }
        }

        .floating-reset-btn {
          position: absolute;
          bottom: 20px;
          right: 20px;
          background: rgba(239, 68, 68, 0.08);
          border: 1px solid rgba(239, 68, 68, 0.15);
          color: #f87171;
          font-family: var(--font-body);
          font-size: 0.75rem;
          font-weight: 500;
          padding: 8px 12px;
          border-radius: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          z-index: 99;
          transition: all 0.2s ease;
        }

        .floating-reset-btn:hover {
          background: #ef4444;
          color: white;
          border-color: transparent;
          box-shadow: 0 4px 12px rgba(239, 68, 68, 0.25);
        }
      `}</style>
    </div>
  );
}
