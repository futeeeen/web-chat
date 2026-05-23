import React, { useState, useEffect } from "react";
import { X, ShieldAlert, Trash2, Megaphone, LogOut, CheckCircle2, Loader2, Users, Settings } from "lucide-react";
import { clearAllMessages, sendMessage, logoutAdmin, kickAllUsers, getDailyLimit, setDailyLimit } from "../firebase";

export default function AdminPanelModal({ isOpen, onClose }) {
  const [broadcastText, setBroadcastText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);
  const [isKicking, setIsKicking] = useState(false);
  const [kickSuccess, setKickSuccess] = useState(false);
  
  const [dailyLimit, setDailyLimitState] = useState(1000);
  const [limitInput, setLimitInput] = useState("1000");
  const [isUpdatingLimit, setIsUpdatingLimit] = useState(false);
  const [limitUpdateSuccess, setLimitUpdateSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const loadLimit = async () => {
        try {
          const currentLimit = await getDailyLimit();
          setDailyLimitState(currentLimit);
          setLimitInput(String(currentLimit));
        } catch (e) {
          console.error("Failed to load daily limit:", e);
        }
      };
      loadLimit();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClearChat = async () => {
    if (!window.confirm("⚠️ 警告：您確定要清空聊天室裡的所有歷史訊息嗎？此動作將永久刪除且無法還原！")) {
      return;
    }

    setIsDeleting(true);
    setDeleteSuccess(false);

    try {
      await clearAllMessages();
      setDeleteSuccess(true);
      setTimeout(() => setDeleteSuccess(false), 3000);
    } catch (error) {
      alert("清空失敗：" + error.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    const cleanText = broadcastText.trim();
    if (!cleanText) return;

    setIsBroadcasting(true);
    setBroadcastSuccess(false);

    try {
      await sendMessage(`📢 系統公告：${cleanText}`, "系統", "", "system", true);
      setBroadcastText("");
      setBroadcastSuccess(true);
      setTimeout(() => setBroadcastSuccess(false), 3000);
    } catch (error) {
      alert("發布公告失敗：" + error.message);
    } finally {
      setIsBroadcasting(false);
    }
  };

  const handleKickAll = async () => {
    if (!window.confirm("⚠️ 您確定要踢除並登出聊天室中所有在線旅人嗎？")) {
      return;
    }

    setIsKicking(true);
    setKickSuccess(false);

    try {
      await kickAllUsers();
      setKickSuccess(true);
      setTimeout(() => setKickSuccess(false), 3000);
    } catch (error) {
      alert("踢除失敗：" + error.message);
    } finally {
      setIsKicking(false);
    }
  };

  const handleUpdateLimit = async (e) => {
    e.preventDefault();
    const limitNum = Number(limitInput);
    if (isNaN(limitNum) || limitNum <= 0) {
      alert("請輸入有效的正整數上限值！");
      return;
    }

    setIsUpdatingLimit(true);
    setLimitUpdateSuccess(false);

    try {
      await setDailyLimit(limitNum);
      setDailyLimitState(limitNum);
      setLimitUpdateSuccess(true);
      setTimeout(() => setLimitUpdateSuccess(false), 3000);
    } catch (error) {
      alert("設定每日上限失敗：" + error.message);
    } finally {
      setIsUpdatingLimit(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
      onClose();
    } catch (error) {
      alert("登出失敗：" + error.message);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel glass-panel-glow anim-fade-in-up">
        <div className="modal-header">
          <div className="header-title-wrapper">
            <ShieldAlert className="icon-pulse" size={24} style={{ color: "hsl(var(--accent-pink))" }} />
            <h3>Aethera 管理員主控台</h3>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="關閉">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="admin-status-card">
            <div className="status-header">
              <span className="badge-verified">已認證管理員</span>
              <span className="admin-email">futens@gmail.com</span>
            </div>
            <p className="status-desc">
              您已成功透過 Google 帳號授權登入。您現在擁有此星空聊天室的最高管理權限。
            </p>
          </div>

          {/* Action: Daily Message Limit Configuration */}
          <form onSubmit={handleUpdateLimit} className="admin-card-section">
            <div className="section-header-info">
              <h4>⚙️ 每日發送上限控制</h4>
              <p>限制當天所有使用者可以發送的總訊息筆數（目前上限：<strong style={{ color: "hsl(var(--accent-pink))" }}>{dailyLimit}</strong> 筆），達到上限時系統會拒絕所有寫入。</p>
            </div>
            <div className="broadcast-input-row">
              <input
                type="number"
                min="1"
                className="form-input broadcast-field"
                placeholder="輸入每日限制上限次數..."
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                required
              />
              <button 
                type="submit" 
                className={`btn btn-primary send-announce-btn ${limitUpdateSuccess ? "btn-success-active" : ""}`}
                disabled={isUpdatingLimit || !limitInput}
              >
                {isUpdatingLimit ? (
                  <Loader2 size={16} className="spinner" />
                ) : limitUpdateSuccess ? (
                  <CheckCircle2 size={16} />
                ) : (
                  "套用限制"
                )}
              </button>
            </div>
          </form>

          {/* Action: Clear Messages */}
          <div className="admin-card-section">
            <div className="section-header-info">
              <h4>🧹 聊天室歷史清除</h4>
              <p>一鍵清空資料庫中的所有訊息紀錄，清空後會向所有人發送系統清空公告。</p>
            </div>
            <button 
              type="button" 
              className={`btn btn-danger ${deleteSuccess ? "btn-success-active" : ""}`}
              onClick={handleClearChat}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 size={16} className="spinner" /> 正在清空資料庫...
                </>
              ) : deleteSuccess ? (
                <>
                  <CheckCircle2 size={16} /> 歷史訊息清空成功！
                </>
              ) : (
                <>
                  <Trash2 size={16} /> 立即清空所有歷史訊息
                </>
              )}
            </button>
          </div>

          {/* Action: Kick All Users */}
          <div className="admin-card-section">
            <div className="section-header-info">
              <h4>🚨 踢除所有旅人</h4>
              <p>一鍵強制登出聊天室內的所有在線旅人（排除管理員），並清除其在線狀態。</p>
            </div>
            <button 
              type="button" 
              className={`btn btn-danger ${kickSuccess ? "btn-success-active" : ""}`}
              onClick={handleKickAll}
              disabled={isKicking}
            >
              {isKicking ? (
                <>
                  <Loader2 size={16} className="spinner" /> 正在剔除旅人...
                </>
              ) : kickSuccess ? (
                <>
                  <CheckCircle2 size={16} /> 所有在線旅人已踢除並登出！
                </>
              ) : (
                <>
                  <Users size={16} style={{ marginRight: 6 }} /> 一鍵踢除所有星空下的旅人
                </>
              )}
            </button>
          </div>

          {/* Action: Broadcast announcement */}
          <form onSubmit={handleSendBroadcast} className="admin-card-section">
            <div className="section-header-info">
              <h4>📢 發布官方系統公告</h4>
              <p>發布一條顯目的星空廣播公告，所有在線旅人均會立即收到此通知。</p>
            </div>
            <div className="broadcast-input-row">
              <input
                type="text"
                className="form-input broadcast-field"
                placeholder="輸入公告內容..."
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                maxLength={100}
                required
              />
              <button 
                type="submit" 
                className={`btn btn-primary send-announce-btn ${broadcastSuccess ? "btn-success-active" : ""}`}
                disabled={isBroadcasting || !broadcastText.trim()}
              >
                {isBroadcasting ? (
                  <Loader2 size={16} className="spinner" />
                ) : broadcastSuccess ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <>
                    <Megaphone size={16} /> 發布
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="admin-footer-actions">
            <button className="btn btn-secondary logout-admin-btn" onClick={handleLogout}>
              <LogOut size={14} /> 登出管理員身份
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(4, 3, 10, 0.7);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
          padding: 20px;
        }

        .modal-content {
          width: 100%;
          max-width: 500px;
          max-height: 90vh;
          max-height: 90dvh;
          border-radius: 20px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          background: rgba(12, 10, 24, 0.9);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 16px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          margin-bottom: 20px;
        }

        .header-title-wrapper {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .header-title-wrapper h3 {
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 1.2rem;
        }

        .icon-pulse {
          animation: pulse 2s infinite ease-in-out;
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }

        .modal-body {
          display: flex;
          flex-direction: column;
          gap: 20px;
          overflow-y: auto;
          padding-right: 6px;
        }

        .admin-status-card {
          background: rgba(236, 72, 153, 0.06);
          border: 1px solid rgba(236, 72, 153, 0.15);
          border-radius: 12px;
          padding: 16px;
        }

        .status-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 8px;
        }

        .badge-verified {
          background: linear-gradient(135deg, #ec4899 0%, #f43f5e 100%);
          color: white;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 99px;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
        }

        .admin-email {
          font-size: 0.9rem;
          font-weight: 600;
          color: hsl(var(--text-primary));
        }

        .status-desc {
          font-size: 0.85rem;
          color: hsl(var(--text-secondary));
          line-height: 1.5;
        }

        .admin-card-section {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 12px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .section-header-info h4 {
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 0.95rem;
          margin-bottom: 4px;
        }

        .section-header-info p {
          font-size: 0.8rem;
          color: hsl(var(--text-muted));
          line-height: 1.4;
        }

        .btn-danger {
          background: rgba(239, 68, 68, 0.15);
          color: #f87171;
          border: 1px solid rgba(239, 68, 68, 0.2);
          width: 100%;
          padding: 12px;
        }

        .btn-danger:hover:not(:disabled) {
          background: #ef4444;
          color: white;
          border-color: transparent;
          box-shadow: 0 4px 15px rgba(239, 68, 68, 0.3);
        }

        .btn-success-active {
          background: hsl(var(--success)) !important;
          color: white !important;
          border-color: transparent !important;
          box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3) !important;
        }

        .broadcast-input-row {
          display: flex;
          gap: 10px;
        }

        .broadcast-field {
          flex: 1;
        }

        .send-announce-btn {
          padding: 0 16px;
          flex-shrink: 0;
        }

        .admin-footer-actions {
          display: flex;
          justify-content: center;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding-top: 16px;
          margin-top: 6px;
        }

        .logout-admin-btn {
          font-size: 0.8rem;
          padding: 8px 16px;
          background: rgba(239, 68, 68, 0.08);
          color: #f87171;
          border-color: rgba(239, 68, 68, 0.12);
        }

        .logout-admin-btn:hover {
          background: rgba(239, 68, 68, 0.15);
          border-color: rgba(239, 68, 68, 0.2);
        }

        .spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
