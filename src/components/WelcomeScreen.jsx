import React, { useState } from "react";
import { MessageSquare, Sparkles, AlertCircle, Database, Lock } from "lucide-react";

const AVATAR_GRADIENTS = [
  { id: "grad1", value: "linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)", label: "星幻粉紫" },
  { id: "grad2", value: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)", label: "海洋極光" },
  { id: "grad3", value: "linear-gradient(135deg, #10b981 0%, #84cc16 100%)", label: "翡翠森林" },
  { id: "grad4", value: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)", label: "熔岩熾火" },
  { id: "grad5", value: "linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)", label: "蜜桃甜心" },
  { id: "grad6", value: "linear-gradient(135deg, #2563eb 0%, #9333ea 100%)", label: "深空星海" }
];

export default function WelcomeScreen({ onJoin, hasDb, onOpenConfig }) {
  const [nickname, setNickname] = useState("");
  const [selectedGrad, setSelectedGrad] = useState(AVATAR_GRADIENTS[0].id);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = nickname.trim();
    if (!cleanName) {
      setError("請輸入一個迷人的名字！");
      return;
    }
    if (cleanName.length > 15) {
      setError("名字太長囉，請保持在 15 個字元內。");
      return;
    }
    
    setError("");
    const avatar = AVATAR_GRADIENTS.find(g => g.id === selectedGrad).value;
    onJoin(cleanName, avatar);
  };

  return (
    <div className="welcome-container glass-panel glass-panel-glow anim-fade-in-up">
      <div className="welcome-header">
        <div className="logo-badge">
          <MessageSquare size={28} style={{ color: "white" }} />
        </div>
        <h1 className="h-title main-logo">AETHERA</h1>
        <p className="welcome-subtitle">即時星空聊天室 • 連接宇宙的對話</p>
      </div>

      {!hasDb ? (
        <div className="db-alert-card">
          <div className="alert-content">
            <AlertCircle size={20} className="alert-icon" />
            <div>
              <h4>資料庫尚未配置</h4>
              <p>需要設定您的 Firebase 專案，聊天室才能開始發送即時訊息。</p>
            </div>
          </div>
          <button className="btn btn-primary alert-action-btn" onClick={onOpenConfig}>
            <Database size={16} /> 立即配置資料庫
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="welcome-form">
          <div className="form-group">
            <label className="input-label">為自己挑選一個稱呼</label>
            <input
              type="text"
              className="form-input welcome-input"
              placeholder="輸入您的暱稱..."
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (e.target.value.trim()) setError("");
              }}
              maxLength={15}
              autoFocus
            />
            {error && <span className="error-text">{error}</span>}
          </div>

          <div className="form-group">
            <label className="input-label">選擇星空代表色 (頭像)</label>
            <div className="avatar-grid">
              {AVATAR_GRADIENTS.map((grad) => {
                const initial = nickname.trim() ? nickname.trim().substring(0, 2).toUpperCase() : "👽";
                return (
                  <button
                    key={grad.id}
                    type="button"
                    className={`avatar-choice ${selectedGrad === grad.id ? "selected" : ""}`}
                    onClick={() => setSelectedGrad(grad.id)}
                    title={grad.label}
                  >
                    <div 
                      className="choice-circle"
                      style={{ background: grad.value }}
                    >
                      {initial}
                    </div>
                    <span className="choice-label">{grad.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn btn-primary welcome-submit-btn">
            <Sparkles size={18} /> 開始對話
          </button>
        </form>
      )}

      <div className="welcome-footer">
        <button className="btn btn-secondary config-toggle-btn" onClick={onOpenConfig}>
          {hasDb ? (
            <>
              <Lock size={13} style={{ marginRight: 4 }} /> 管理員登入及設定
            </>
          ) : (
            <>
              <Database size={13} style={{ marginRight: 4 }} /> 手動連線資料庫
            </>
          )}
        </button>
      </div>

      <style>{`
        .welcome-container {
          width: 100%;
          max-width: 480px;
          border-radius: 24px;
          padding: 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
          z-index: 10;
          margin: auto;
        }

        @media (max-width: 500px) {
          .welcome-container {
            padding: 24px 16px;
            max-width: 95%;
            border-radius: 16px;
          }
        }

        .welcome-header {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          margin-bottom: 32px;
        }

        .logo-badge {
          width: 60px;
          height: 60px;
          border-radius: 18px;
          background: linear-gradient(135deg, hsl(var(--accent-purple)) 0%, hsl(var(--accent-pink)) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 24px 0 hsl(var(--accent-purple-glow));
          margin-bottom: 16px;
        }

        .main-logo {
          font-size: 2.2rem;
          letter-spacing: 0.1em;
          margin-bottom: 6px;
        }

        .welcome-subtitle {
          font-size: 0.9rem;
          color: hsl(var(--text-secondary));
          letter-spacing: 0.05em;
        }

        .welcome-form {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .input-label {
          font-size: 0.85rem;
          font-weight: 600;
          color: hsl(var(--text-secondary));
          margin-bottom: 8px;
          display: block;
        }

        .welcome-input {
          text-align: center;
          font-size: 1.1rem;
          font-weight: 500;
          letter-spacing: 0.05em;
        }

        .error-text {
          color: hsl(var(--danger));
          font-size: 0.8rem;
          margin-top: 6px;
          display: block;
        }

        .avatar-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          width: 100%;
        }

        @media (max-width: 400px) {
          .avatar-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }
        }

        .avatar-choice {
          background: transparent;
          border: none;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          outline: none;
          padding: 8px;
          border-radius: 12px;
          transition: all 0.2s ease;
        }

        .avatar-choice:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .avatar-choice.selected {
          background: rgba(255, 255, 255, 0.08);
          box-shadow: inset 0 0 0 2px hsl(var(--accent-purple));
        }

        .choice-circle {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-family: var(--font-heading);
          font-weight: 800;
          font-size: 1rem;
          border: 2px solid rgba(255, 255, 255, 0.15);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
          transition: transform 0.2s ease;
        }

        .avatar-choice:hover .choice-circle {
          transform: scale(1.08) rotate(4deg);
        }

        .choice-label {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          font-weight: 500;
        }

        .welcome-submit-btn {
          width: 100%;
          padding: 14px;
          font-size: 1.05rem;
          margin-top: 10px;
        }

        .db-alert-card {
          width: 100%;
          background: rgba(239, 68, 68, 0.06);
          border: 1px solid rgba(239, 68, 68, 0.15);
          border-radius: 16px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .alert-content {
          display: flex;
          gap: 12px;
          color: hsl(var(--text-secondary));
          font-size: 0.85rem;
          line-height: 1.5;
        }

        .alert-icon {
          color: #ef4444;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .alert-content h4 {
          color: hsl(var(--text-primary));
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 0.95rem;
          margin-bottom: 4px;
        }

        .alert-action-btn {
          width: 100%;
          background: #ef4444;
          box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
        }

        .alert-action-btn:hover {
          background: #f87171;
          box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4);
        }

        .welcome-footer {
          width: 100%;
          margin-top: 28px;
          display: flex;
          justify-content: center;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          padding-top: 20px;
        }

        .config-toggle-btn {
          font-size: 0.8rem;
          padding: 8px 16px;
        }
      `}</style>
    </div>
  );
}
