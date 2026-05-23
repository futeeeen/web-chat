import React, { useState, useEffect, useRef } from "react";
import { 
  SendHorizontal, 
  Smile, 
  Database, 
  LogOut, 
  MessageCircle, 
  Users, 
  Globe, 
  Cpu,
  ChevronRight
} from "lucide-react";
import EmojiPicker from "./EmojiPicker";
import { 
  sendMessage, 
  subscribeToMessages, 
  setUserOnline, 
  setUserOffline, 
  subscribeToOnlineUsers,
  deleteUserDocBeacon,
  subscribeToUserDoc
} from "../firebase";

export default function ChatRoom({ user, onLeave }) {
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);

  // Generate random starry background once on mount
  const starsRef = useRef([]);
  if (starsRef.current.length === 0) {
    const starCount = 38; // Increased density for spectacular starry feel!
    const tempStars = [];
    for (let i = 0; i < starCount; i++) {
      const isSparkle = Math.random() > 0.75; // 25% are sparkle stars, 75% are dot stars
      tempStars.push({
        id: i,
        top: Math.random() * 100,
        left: Math.random() * 100,
        size: Math.random() * 2.5 + 1.2, // 1.2px to 3.7px random sizes
        delay: Math.random() * 6,
        duration: Math.random() * 4 + 4,
        isSparkle
      });
    }
    starsRef.current = tempStars;
  }

  // Subscribe to messages and presence in Firestore
  useEffect(() => {
    // 1. Mark user as online immediately
    setUserOnline(user.id, user.nickname, user.avatar);

    // 2. Send join system message
    const notifyJoin = async () => {
      try {
        await sendMessage(`✨ ${user.nickname} 進入了星空聊天室 ✨`, "系統", "", "system", true);
      } catch (err) {
        console.error("發送加入通知失敗:", err);
      }
    };
    notifyJoin();

    // 3. Heartbeat timer (refresh presence every 12 seconds to keep it very active)
    const presenceHeartbeat = setInterval(() => {
      setUserOnline(user.id, user.nickname, user.avatar);
    }, 12000);

    // 4. Subscribe to active messages
    const unsubscribeMessages = subscribeToMessages((newMessages) => {
      setMessages(newMessages);
    });

    // 5. Subscribe to online users list with auto stale-filtering and P2P self-healing
    const unsubscribeUsers = subscribeToOnlineUsers((activeUsers) => {
      const now = Date.now();
      const staleThreshold = 30000; // 30 seconds
      
      const cleanUsers = activeUsers.filter((u) => {
        if (u.id === user.id) return true;
        if (!u.lastActive) return true;
        
        const lastActiveTime = u.lastActive.toDate ? u.lastActive.toDate().getTime() : new Date(u.lastActive).getTime();
        const age = now - lastActiveTime;
        
        if (age > staleThreshold) {
          // Self-heal: asynchronously delete stale user doc from Firestore
          setUserOffline(u.id);
          return false;
        }
        return true;
      });
      
      setOnlineUsers(cleanUsers);
    });

    // 5.5 Subscribe to own user document presence changes (handles admin kick-out)
    let hasBeenOnline = false;
    const unsubscribeOwnDoc = subscribeToUserDoc(user.id, (exists) => {
      if (exists) {
        hasBeenOnline = true;
      } else if (hasBeenOnline) {
        alert("⚠️ 您已被管理員移出聊天室！");
        onLeave();
      }
    });

    // 6. Handle abrupt tab close (beforeunload) using bulletproof sendBeacon-like REST Delete
    const handleTabClose = () => {
      deleteUserDocBeacon(user.id);
    };
    window.addEventListener("beforeunload", handleTabClose);

    // Cleanups on unmount
    return () => {
      clearInterval(presenceHeartbeat);
      unsubscribeMessages();
      unsubscribeUsers();
      unsubscribeOwnDoc();
      window.removeEventListener("beforeunload", handleTabClose);
      
      // Set offline and send exit system message
      setUserOffline(user.id);
      deleteUserDocBeacon(user.id); // Double insurance
      sendMessage(`👋 ${user.nickname} 悄悄地離開了...`, "系統", "", "system", true);
    };
  }, [user.id, user.nickname, user.avatar]);

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text) return;

    setInputText("");
    setIsEmojiOpen(false);

    try {
      // Actively refresh presence on sending message to self-heal and keep active
      setUserOnline(user.id, user.nickname, user.avatar);
      await sendMessage(text, user.nickname, user.avatar, user.id);
    } catch (err) {
      alert(err.message || "傳送失敗，請確認網路或資料庫設定是否正確。");
    }
  };

  const handleSelectEmoji = (emoji) => {
    setInputText((prev) => prev + emoji);
  };

  const formatTime = (createdAt) => {
    if (!createdAt) return "傳送中...";
    // Handle Firestore serverTimestamp or regular date
    const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    return date.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" });
  };

  // Deduplicate and ensure current user is always listed first as "我" (guarantees local presence is always shown)
  const visibleUsers = [...onlineUsers];
  
  // Deduplicate by ID to prevent ghost duplicate entries from fast re-joins / abrupt reloads
  const uniqueUsersMap = new Map();
  visibleUsers.forEach(u => {
    if (u.id) uniqueUsersMap.set(u.id, u);
  });
  
  const deduplicatedUsers = Array.from(uniqueUsersMap.values());
  
  const meIndex = deduplicatedUsers.findIndex(u => u.id === user.id);
  if (meIndex === -1) {
    // If not synced to firestore collection yet, prepend self locally
    deduplicatedUsers.unshift({
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar
    });
  } else {
    // If present, move "me" to the very top
    const me = deduplicatedUsers.splice(meIndex, 1)[0];
    me.nickname = user.nickname;
    me.avatar = user.avatar;
    deduplicatedUsers.unshift(me);
  }

  return (
    <div className="chatroom-layout glass-panel">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div 
          className="sidebar-backdrop" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Panel */}
      <aside className={`chatroom-sidebar ${isSidebarOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-dot"></div>
          <h2 className="h-title sidebar-logo">AETHERA</h2>
        </div>

        <div className="sidebar-section">
          <h4 className="section-title"><Globe size={13} /> 連線狀態</h4>
          <div className="status-indicator">
            <span className="pulse-dot"></span>
            <span className="status-label">已連線</span>
          </div>
        </div>

        <div className="sidebar-section scrollable-section">
          <h4 className="section-title"><Users size={13} /> 星空下的旅人 ({deduplicatedUsers.length})</h4>
          <div className="user-list">
            {deduplicatedUsers.map((chatter) => {
              const isMe = chatter.id === user.id;
              const firstLetter = chatter.nickname.substring(0, 1).toUpperCase();
              return (
                <div key={chatter.id} className={`user-item ${isMe ? "current-user-item" : ""}`}>
                  <div className="chatter-avatar" style={{ background: chatter.avatar }}>
                    {firstLetter}
                  </div>
                  <div className="user-details">
                    <span className="user-name">{chatter.nickname}</span>
                    <span className="user-tag">{isMe ? "我" : "在線中"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="current-user-card">
            <div className="avatar-circle user-card-avatar" style={{ background: user.avatar, width: 42, height: 42, fontSize: "0.85rem" }}>
              {user.nickname.substring(0, 2).toUpperCase()}
            </div>
            <div className="user-card-info">
              <span className="card-name">{user.nickname}</span>
              <span className="card-role">星空聊天員</span>
            </div>
          </div>
          
          <div className="sidebar-actions">
            <button 
              className="btn btn-secondary logout-btn-sm" 
              onClick={onLeave} 
              title="退出聊天" 
              style={{ flex: 1 }}
            >
              <LogOut size={15} style={{ flexShrink: 0 }} /> 退出
            </button>
          </div>
        </div>
      </aside>

      {/* Main Chat Panel */}
      <main className="chat-main-panel">
        <header className="chat-header">
          <button className="mobile-toggle" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            <Users size={18} />
          </button>
          <div className="chat-header-info">
            <h3>🌌 星空大廳</h3>
            <span className="chat-header-subtitle">即時同步已啟用</span>
          </div>
        </header>

        {/* Dynamic Space Stars Twinkling Background */}
        <div className="space-stars-background">
          {starsRef.current.map((star) => (
            <div 
              key={star.id} 
              className={`space-star ${star.isSparkle ? "star-sparkle" : "star-dot"}`}
              style={{
                top: `${star.top}%`,
                left: `${star.left}%`,
                width: star.isSparkle ? "auto" : `${star.size}px`,
                height: star.isSparkle ? "auto" : `${star.size}px`,
                animationDelay: `${star.delay}s`,
                animationDuration: `${star.duration}s`
              }}
            >
              {star.isSparkle && (
                <svg viewBox="0 0 24 24" width="12" height="12" fill="white">
                  <path d="M12,2 L14.5,9.5 L22,12 L14.5,14.5 L12,22 L9.5,14.5 L2,12 L9.5,9.5 Z" />
                </svg>
              )}
            </div>
          ))}
        </div>

        {/* Floating Astronaut Watermark */}
        <div className="floating-astronaut-container">
          <svg viewBox="0 0 120 120" width="100" height="100" className="floating-astronaut-svg">
            {/* Visor / Helmet */}
            <ellipse cx="60" cy="55" rx="30" ry="26" fill="rgba(255, 255, 255, 0.12)" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="2" />
            <path d="M 60 25 A 35 35 0 0 0 25 60 A 35 35 0 0 0 60 95 A 35 35 0 0 0 95 60 A 35 35 0 0 0 60 25 Z" fill="none" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" />
            {/* Shield Glass */}
            <ellipse cx="60" cy="53" rx="22" ry="16" fill="url(#visorGrad)" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1.5" />
            {/* Suit details */}
            <rect x="42" y="81" width="36" height="30" rx="10" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.18)" strokeWidth="2" />
            {/* Back Pack */}
            <rect x="30" y="70" width="12" height="35" rx="4" fill="rgba(255, 255, 255, 0.06)" />
            <rect x="78" y="70" width="12" height="35" rx="4" fill="rgba(255, 255, 255, 0.06)" />
            {/* Star Reflection */}
            <circle cx="50" cy="47" r="2" fill="white" opacity="0.8" />
            <circle cx="70" cy="58" r="1.5" fill="white" opacity="0.6" />
            {/* Antenna */}
            <line x1="60" y1="25" x2="60" y2="12" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="2" />
            <circle cx="60" cy="10" r="3" fill="hsl(327, 83%, 53%)" className="antenna-glow" />
            <defs>
              <linearGradient id="visorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(262, 83%, 58%)" stopOpacity="0.5" />
                <stop offset="100%" stopColor="hsl(327, 83%, 53%)" stopOpacity="0.5" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Floating UFO Watermark */}
        <div className="floating-ufo-container">
          <svg viewBox="0 0 120 120" width="90" height="90" className="floating-ufo-svg">
            {/* Glass Dome */}
            <ellipse cx="60" cy="50" rx="20" ry="14" fill="url(#ufoVisorGrad)" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1.5" />
            
            {/* Little Cute Alien inside */}
            <circle cx="60" cy="46" r="6" fill="#8bf65c" />
            <circle cx="58" cy="45" r="1.5" fill="black" />
            <circle cx="62" cy="45" r="1.5" fill="black" />
            
            {/* Saucer Base (Metal) */}
            <ellipse cx="60" cy="62" rx="42" ry="12" fill="rgba(255, 255, 255, 0.12)" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="2" />
            <ellipse cx="60" cy="66" rx="35" ry="8" fill="rgba(255, 255, 255, 0.08)" />
            
            {/* Twinkling UFO Lights */}
            <circle cx="32" cy="62" r="2.5" fill="hsl(327, 83%, 53%)" className="ufo-light-blink-1" />
            <circle cx="46" cy="65" r="2.5" fill="white" className="ufo-light-blink-2" />
            <circle cx="60" cy="66" r="2.5" fill="hsl(262, 83%, 58%)" className="ufo-light-blink-3" />
            <circle cx="74" cy="65" r="2.5" fill="white" className="ufo-light-blink-2" />
            <circle cx="88" cy="62" r="2.5" fill="hsl(327, 83%, 53%)" className="ufo-light-blink-1" />
            
            {/* UFO Tractor Beam */}
            <polygon points="45,69 75,69 90,105 30,105" fill="url(#ufoBeamGrad)" opacity="0.15" />
            
            <defs>
              <linearGradient id="ufoVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(262, 83%, 58%)" stopOpacity="0.4" />
                <stop offset="100%" stopColor="hsl(327, 83%, 53%)" stopOpacity="0.4" />
              </linearGradient>
              <linearGradient id="ufoBeamGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="white" stopOpacity="0.8" />
                <stop offset="100%" stopColor="hsl(262, 83%, 58%)" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Message Viewport */}
        <div className="messages-viewport" onClick={() => { setIsEmojiOpen(false); setIsSidebarOpen(false); }}>
          {messages.length === 0 ? (
            <div className="empty-chat-placeholder">
              <div className="empty-glow">
                <MessageCircle size={40} className="empty-icon" />
              </div>
              <h4>此處靜謐無聲</h4>
              <p>星空下暫無訊息，做第一個開口的人吧！</p>
            </div>
          ) : (
            <div className="messages-list">
              {messages.map((msg) => {
                if (msg.system) {
                  return (
                    <div key={msg.id} className="system-message-row">
                      <span className="system-message-badge">{msg.text}</span>
                    </div>
                  );
                }

                const isSelf = msg.userId === user.id;
                const letter = msg.sender.substring(0, 1).toUpperCase();

                return (
                  <div key={msg.id} className={`message-row ${isSelf ? "self-row" : "other-row"}`}>
                    {!isSelf && (
                      <div className="message-avatar" style={{ background: msg.avatar }} title={msg.sender}>
                        {letter}
                      </div>
                    )}
                    <div className="message-bubble-wrapper">
                      {!isSelf && <span className="message-sender-name">{msg.sender}</span>}
                      <div className="message-bubble">
                        <span className="message-text">{msg.text}</span>
                        <span className="message-time">{formatTime(msg.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Message Input Panel */}
        <div className="input-panel">
          <form onSubmit={handleSend} className="input-form">
            <button
              type="button"
              className={`btn-icon emoji-toggle-btn ${isEmojiOpen ? "emoji-active" : ""}`}
              onClick={() => setIsEmojiOpen(!isEmojiOpen)}
            >
              <Smile size={20} />
            </button>
            
            <input
              type="text"
              className="form-input chat-input-field"
              placeholder="與星空對話..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              maxLength={200}
            />

            <button type="submit" className="btn btn-primary send-btn" disabled={!inputText.trim()}>
              <SendHorizontal size={18} />
              <span className="btn-send-text">發送</span>
            </button>
          </form>

          {/* Emoji Picker Popover */}
          <EmojiPicker
            isOpen={isEmojiOpen}
            onSelect={handleSelectEmoji}
            onClose={() => setIsEmojiOpen(false)}
          />
        </div>
      </main>

      <style>{`
        .chatroom-layout {
          width: 100%;
          height: 100%;
          display: flex;
          border-radius: 24px;
          overflow: hidden;
        }

        /* Sidebar styling */
        .chatroom-sidebar {
          width: 280px;
          border-right: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(10, 8, 26, 0.6);
          display: flex;
          flex-direction: column;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          z-index: 100;
        }

        @media (max-width: 768px) {
          .chatroom-sidebar {
            position: absolute;
            left: 0;
            top: 0;
            height: 100%;
            transform: translateX(-100%);
            box-shadow: 10px 0 30px rgba(0, 0, 0, 0.5);
          }

          .chatroom-sidebar.mobile-open {
            transform: translateX(0);
          }

          .sidebar-backdrop {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(4, 3, 10, 0.55);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            z-index: 90;
            animation: backdropFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          
          @keyframes backdropFadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        }

        .sidebar-brand {
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 10px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .brand-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: linear-gradient(135deg, hsl(var(--accent-purple)) 0%, hsl(var(--accent-pink)) 100%);
          box-shadow: 0 0 10px 0 hsl(var(--accent-purple-glow));
        }

        .sidebar-logo {
          font-size: 1.3rem;
          letter-spacing: 0.1em;
        }

        .sidebar-section {
          padding: 20px 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .scrollable-section {
          flex: 1;
          overflow-y: auto;
          padding-bottom: 20px;
        }

        .section-title {
          font-size: 0.75rem;
          font-weight: 700;
          color: hsl(var(--text-muted));
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(34, 197, 94, 0.06);
          border: 1px solid rgba(34, 197, 94, 0.15);
          padding: 8px 12px;
          border-radius: 8px;
        }

        .pulse-dot {
          width: 6px;
          height: 6px;
          background-color: #22c55e;
          border-radius: 50%;
          box-shadow: 0 0 8px #22c55e;
          animation: dot-pulse 1.5s infinite;
        }

        @keyframes dot-pulse {
          0% { transform: scale(0.9); opacity: 0.6; }
          50% { transform: scale(1.2); opacity: 1; }
          100% { transform: scale(0.9); opacity: 0.6; }
        }

        .status-label {
          font-size: 0.8rem;
          color: #4ade80;
          font-weight: 600;
        }

        .user-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .user-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.04);
        }

        .current-user-item {
          background: rgba(139, 92, 246, 0.06);
          border-color: rgba(139, 92, 246, 0.15);
        }

        .chatter-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 700;
          font-size: 0.75rem;
          border: 1px solid rgba(255, 255, 255, 0.15);
        }

        .user-details {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .user-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: hsl(var(--text-primary));
        }

        .user-tag {
          font-size: 0.7rem;
          color: hsl(var(--text-muted));
        }

        .sidebar-footer {
          padding: 20px 24px;
          background: rgba(5, 4, 15, 0.4);
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .current-user-card {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .user-card-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .card-name {
          font-size: 0.9rem;
          font-weight: 600;
          color: hsl(var(--text-primary));
        }

        .card-role {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
        }

        .sidebar-actions {
          display: flex;
          gap: 8px;
        }

        .config-btn-sm {
          padding: 8px;
          flex: 1;
        }

        .logout-btn-sm {
          padding: 8px 16px;
          flex: 2;
          background: rgba(239, 68, 68, 0.1);
          color: #f87171;
          border-color: rgba(239, 68, 68, 0.15);
        }

        .logout-btn-sm:hover {
          background: #ef4444;
          color: white;
          border-color: transparent;
        }

        /* Main Chat Area styling */
        .chat-main-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: rgba(8, 6, 20, 0.3);
          height: 100%;
          position: relative;
        }

        .chat-header {
          height: 70px;
          padding: 0 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
          z-index: 99;
          background: rgba(18, 16, 35, 0.2);
          backdrop-filter: blur(8px);
        }

        .chat-header-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .chat-header-info h3 {
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 1.05rem;
        }

        .chat-header-subtitle {
          font-size: 0.75rem;
          color: #4ade80;
          font-weight: 500;
        }

        .mobile-toggle {
          display: none;
          background: transparent;
          border: none;
          color: hsl(var(--text-primary));
          cursor: pointer;
        }

        .config-btn-header {
          font-size: 0.8rem;
          padding: 8px 14px;
        }

        @media (max-width: 768px) {
          .mobile-toggle {
            display: block;
            margin-right: 12px;
          }

          .config-btn-header {
            display: none;
          }
        }

        /* Messages view styling */
        .messages-viewport {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
          display: flex;
          flex-direction: column;
        }

        @media (max-width: 480px) {
          .messages-viewport {
            padding: 16px 12px;
          }
          .chat-header {
            padding: 0 16px;
          }
        }

        .empty-chat-placeholder {
          margin: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          max-width: 300px;
        }

        .empty-glow {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: rgba(139, 92, 246, 0.08);
          border: 1px solid rgba(139, 92, 246, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
          box-shadow: 0 0 30px 0 hsl(var(--accent-purple-glow));
        }

        .empty-icon {
          color: #a78bfa;
          animation: float 3s infinite ease-in-out;
        }

        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }

        .empty-chat-placeholder h4 {
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 1.1rem;
          margin-bottom: 8px;
        }

        .empty-chat-placeholder p {
          font-size: 0.85rem;
          color: hsl(var(--text-muted));
          line-height: 1.5;
        }

        .messages-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
          width: 100%;
        }

        .system-message-row {
          display: flex;
          justify-content: center;
          width: 100%;
          margin: 4px 0;
        }

        .system-message-badge {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.06);
          padding: 6px 14px;
          border-radius: 99px;
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          font-weight: 500;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .message-row {
          display: flex;
          align-items: flex-end;
          gap: 12px;
          max-width: 75%;
          animation: fadeInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @media (max-width: 500px) {
          .message-row {
            max-width: 90%;
          }
        }

        .self-row {
          align-self: flex-end;
          flex-direction: row-reverse;
        }

        .other-row {
          align-self: flex-start;
        }

        .message-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 800;
          font-size: 0.85rem;
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.15);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
        }

        .message-bubble-wrapper {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .self-row .message-bubble-wrapper {
          align-items: flex-end;
        }

        .other-row .message-bubble-wrapper {
          align-items: flex-start;
        }

        .message-sender-name {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          font-weight: 600;
          margin-left: 2px;
        }

        .message-bubble {
          padding: 12px 16px;
          border-radius: 18px;
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 4px;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
        }

        .self-row .message-bubble {
          background: linear-gradient(135deg, hsl(var(--accent-purple)) 0%, hsl(var(--accent-pink)) 100%);
          border-bottom-right-radius: 4px;
          color: white;
        }

        .other-row .message-bubble {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-bottom-left-radius: 4px;
          color: hsl(var(--text-primary));
        }

        .message-text {
          font-size: 0.95rem;
          line-height: 1.5;
          word-break: break-word;
          white-space: pre-wrap;
        }

        .message-time {
          font-size: 0.65rem;
          align-self: flex-end;
          opacity: 0.6;
        }

        .self-row .message-time {
          color: rgba(255, 255, 255, 0.85);
        }

        .other-row .message-time {
          color: hsl(var(--text-muted));
        }

        /* Message input styling */
        .input-panel {
          height: 80px;
          padding: 0 24px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          position: relative;
          background: rgba(18, 16, 35, 0.3);
          backdrop-filter: blur(8px);
        }

        @media (max-width: 480px) {
          .input-panel {
            padding: 0 12px;
          }
        }

        .input-form {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .emoji-toggle-btn {
          flex-shrink: 0;
        }

        .emoji-toggle-btn.emoji-active {
          background: rgba(139, 92, 246, 0.15);
          color: #a78bfa;
          border-color: rgba(139, 92, 246, 0.25);
        }

        .chat-input-field {
          flex: 1;
        }

        .send-btn {
          flex-shrink: 0;
          height: 44px;
          padding: 0 20px;
        }

        @media (max-width: 480px) {
          .btn-send-text {
            display: none;
          }
          .send-btn {
            padding: 0;
            width: 44px;
            height: 44px;
            border-radius: 50%;
          }
        }

        /* Floating Astronaut Styling */
        .floating-astronaut-container {
          position: absolute;
          width: 140px;
          height: 140px;
          pointer-events: none;
          z-index: 0;
          opacity: 0.18;
          animation: lazyFloat 24s infinite ease-in-out;
          bottom: 120px;
          right: 60px;
        }

        .floating-astronaut-svg {
          width: 100%;
          height: 100%;
          filter: drop-shadow(0 0 20px hsl(var(--accent-purple-glow)));
          animation: slowRotate 15s infinite ease-in-out;
        }

        @keyframes lazyFloat {
          0% {
            transform: translate(0, 0) scale(1);
          }
          25% {
            transform: translate(-40px, -60px) scale(1.05);
          }
          50% {
            transform: translate(-80px, -20px) scale(0.95);
          }
          75% {
            transform: translate(-30px, 40px) scale(1.02);
          }
          100% {
            transform: translate(0, 0) scale(1);
          }
        }

        @keyframes slowRotate {
          0%, 100% {
            transform: rotate(-10deg);
          }
          50% {
            transform: rotate(15deg);
          }
        }
        
        .antenna-glow {
          animation: antennaBlink 2s infinite ease-in-out;
        }
        
        @keyframes antennaBlink {
          0%, 100% { opacity: 0.3; filter: brightness(0.8); }
          50% { opacity: 1; filter: brightness(1.6); }
        }

        /* Twinkling Star Background Styles */
        .space-stars-background {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
          overflow: hidden;
        }

        .space-star {
          position: absolute;
          opacity: 0;
          animation: starTwinkle infinite ease-in-out;
        }

        .star-dot {
          background: white;
          border-radius: 50%;
          box-shadow: 0 0 8px 1.5px rgba(255, 255, 255, 0.7);
        }

        .star-sparkle {
          display: flex;
          align-items: center;
          justify-content: center;
          filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.85));
        }

        @keyframes starTwinkle {
          0%, 100% {
            opacity: 0;
            transform: scale(0.5) rotate(0deg);
          }
          50% {
            opacity: 0.75;
            transform: scale(1.15) rotate(45deg);
          }
        }

        /* Floating UFO Watermark Styling */
        .floating-ufo-container {
          position: absolute;
          width: 110px;
          height: 110px;
          pointer-events: none;
          z-index: 0;
          opacity: 0.16;
          animation: ufoFloat 28s infinite ease-in-out;
          top: 90px;
          left: 60px;
        }

        .floating-ufo-svg {
          width: 100%;
          height: 100%;
          filter: drop-shadow(0 0 15px hsl(var(--accent-purple-glow)));
          animation: slowTilt 18s infinite ease-in-out;
        }

        @keyframes ufoFloat {
          0% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(90px, 50px) scale(0.95);
          }
          66% {
            transform: translate(50px, -20px) scale(1.05);
          }
          100% {
            transform: translate(0, 0) scale(1);
          }
        }

        @keyframes slowTilt {
          0%, 100% {
            transform: rotate(-5deg);
          }
          50% {
            transform: rotate(8deg);
          }
        }

        .ufo-light-blink-1 {
          animation: ufoBlink 1.2s infinite ease-in-out;
        }
        .ufo-light-blink-2 {
          animation: ufoBlink 1.2s infinite ease-in-out;
          animation-delay: 0.4s;
        }
        .ufo-light-blink-3 {
          animation: ufoBlink 1.2s infinite ease-in-out;
          animation-delay: 0.8s;
        }
        
        @keyframes ufoBlink {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; filter: brightness(1.8); }
        }

      `}</style>
    </div>
  );
}
