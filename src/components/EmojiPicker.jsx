import React from "react";

const EMOJI_CATEGORIES = [
  {
    name: "表情",
    emojis: ["😄", "😆", "😊", "😍", "🥰", "😘", "😜", "😎", "🤔", "😴", "😭", "😡", "😱", "🥳", "🤯", "👽"]
  },
  {
    name: "愛心",
    emojis: ["❤️", "💖", "💗", "💓", "💞", "💕", "💘", "💜", "💙", "💚", "💛", "🧡", "🖤", "🤍", "💔", "❣️"]
  },
  {
    name: "星空與手勢",
    emojis: ["✨", "🌟", "⭐", "💫", "☄️", "🪐", "🌌", "🌠", "🌙", "☀️", "👍", "✌️", "👌", "👏", "🚀", "🎉"]
  }
];

export default function EmojiPicker({ isOpen, onSelect, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="emoji-picker-popover glass-panel anim-fade-in-up">
      <div className="emoji-picker-header">
        <span>快捷表情符號</span>
        <button className="emoji-close" onClick={onClose}>&times;</button>
      </div>
      <div className="emoji-picker-body">
        {EMOJI_CATEGORIES.map((cat, idx) => (
          <div key={idx} className="emoji-category-section">
            <h5 className="category-title">{cat.name}</h5>
            <div className="emoji-grid">
              {cat.emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="emoji-btn"
                  onClick={() => onSelect(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .emoji-picker-popover {
          position: absolute;
          bottom: 80px;
          right: 20px;
          width: 320px;
          border-radius: 16px;
          z-index: 100;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.4);
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        @media (max-width: 480px) {
          .emoji-picker-popover {
            width: calc(100% - 40px);
            right: 20px;
            bottom: 75px;
          }
        }

        .emoji-picker-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          background: rgba(255, 255, 255, 0.05);
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          font-size: 0.8rem;
          font-weight: 600;
          color: hsl(var(--text-secondary));
        }

        .emoji-close {
          background: transparent;
          border: none;
          color: hsl(var(--text-muted));
          font-size: 1.1rem;
          cursor: pointer;
          line-height: 1;
        }

        .emoji-close:hover {
          color: hsl(var(--text-primary));
        }

        .emoji-picker-body {
          max-height: 240px;
          overflow-y: auto;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .emoji-category-section {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .category-title {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          font-weight: 600;
          margin-bottom: 2px;
        }

        .emoji-grid {
          display: grid;
          grid-template-columns: repeat(8, 1fr);
          gap: 6px;
        }

        .emoji-btn {
          background: transparent;
          border: none;
          font-size: 1.25rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          border-radius: 6px;
          transition: background 0.15s ease, transform 0.1s ease;
        }

        .emoji-btn:hover {
          background: rgba(255, 255, 255, 0.08);
          transform: scale(1.15);
        }

        .emoji-btn:active {
          transform: scale(0.95);
        }
      `}</style>
    </div>
  );
}
