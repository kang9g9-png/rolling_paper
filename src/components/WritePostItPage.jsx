import React, { useState } from 'react';
import { Sparkles, ArrowLeft, Send, Smile } from 'lucide-react';

const PASTEL_COLORS = [
  { name: '노란색', value: '#FEF08A', text: '#854D0E' },
  { name: '초록색', value: '#BBF7D0', text: '#166534' },
  { name: '파란색', value: '#BAE6FD', text: '#075985' },
  { name: '분홍색', value: '#FBCFE8', text: '#9D174D' },
  { name: '보라색', value: '#E9D5FF', text: '#6B21A8' },
];

const EMOJIS = ['🎉', '🎂', '❤️', '👍', '👏', '🥳', '💌', '⭐'];

function WritePostItPage({ supabase, session, board, onNavigateToBoard, onBackToDashboard }) {
  const [nickname, setNickname] = useState('');
  const [content, setContent] = useState('');
  const [selectedColor, setSelectedColor] = useState(PASTEL_COLORS[0].value);
  const [selectedEmoji, setSelectedEmoji] = useState('');
  const [loading, setLoading] = useState(false);

  const colorMap = {
    '#FEF08A': '#854D0E',
    '#BBF7D0': '#166534',
    '#BAE6FD': '#075985',
    '#FBCFE8': '#9D174D',
    '#E9D5FF': '#6B21A8',
  };

  const textColor = colorMap[selectedColor] || '#000000';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nickname.trim() || !content.trim()) return;

    setLoading(true);

    // Centered random starting coordinate inside the boundary limit (20% to 60%)
    const startX = 20 + Math.random() * 40;
    const startY = 20 + Math.random() * 40;
    const rotation = Math.floor(Math.random() * 13) - 6;

    const newRecord = {
      board_id: board.id,
      content: content.trim(),
      sender: nickname.trim(),
      bg_color: selectedColor,
      text_color: textColor,
      x_position: parseFloat(startX.toFixed(2)),
      y_position: parseFloat(startY.toFixed(2)),
      z_index: rotation,
      emoji: selectedEmoji || null,
      writer_id: session?.user?.id || null,
    };

    try {
      const { error } = await supabase
        .from('messages')
        .insert([newRecord]);

      if (error) throw error;

      // Navigate to the board view after successful insert
      onNavigateToBoard();
    } catch (err) {
      alert(`메시지 등록에 실패했습니다: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      style={{ background: board.background_color || '#020617' }} 
      className="min-h-screen w-screen flex flex-col items-center justify-center p-4 selection:bg-indigo-500/30 overflow-y-auto"
    >
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        
        {/* Left Side: Form Container */}
        <div className="glass-panel rounded-3xl p-8 shadow-2xl border border-slate-800/80 bg-slate-950/80 text-slate-100 w-full">
          
          {/* Header & Back Buttons */}
          <div className="flex justify-between items-center mb-6">
            <button
              onClick={onNavigateToBoard}
              className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors"
            >
              <ArrowLeft size={14} />
              보드로 돌아가기
            </button>
            {session && (
              <button
                onClick={onBackToDashboard}
                className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
              >
                대시보드로 가기
              </button>
            )}
          </div>

          <div className="space-y-2 mb-6">
            <div className="inline-flex gap-1 items-center px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 text-[10px] font-bold border border-indigo-500/20">
              <Sparkles size={11} />
              <span>{board.title}</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-200 to-slate-150 bg-clip-text text-transparent">
              롤링페이퍼 마음 남기기
            </h2>
            <p className="text-slate-400 text-xs leading-relaxed">
              작성하신 따뜻한 메시지는 실시간 보드 캔버스에 포스트잇으로 정성스럽게 부착됩니다.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Nickname Input */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                작성자 닉네임 (Sender)
              </label>
              <input
                type="text"
                maxLength={15}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="보여질 닉네임을 입력하세요 (최대 15자)"
                required
                className="w-full bg-slate-900 border border-slate-800/80 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 placeholder:text-slate-500"
              />
            </div>

            {/* Message Content Textarea */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                전하고 싶은 말 (Content)
              </label>
              <textarea
                maxLength={120}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="축하, 응원, 감사의 마음을 작성해보세요 (최대 120자)"
                required
                rows={4}
                className="w-full bg-slate-900 border border-slate-800/80 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 resize-none placeholder:text-slate-500"
              />
            </div>

            {/* Color Selection */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-2.5 uppercase tracking-wide">
                포스트잇 색상 선택
              </label>
              <div className="flex gap-2.5">
                {PASTEL_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSelectedColor(c.value)}
                    style={{ backgroundColor: c.value }}
                    className={`w-9 h-9 rounded-full border-2 transition-all duration-150 ${
                      selectedColor === c.value
                        ? 'border-indigo-500 scale-110 shadow-lg shadow-indigo-500/20'
                        : 'border-slate-800/20 hover:scale-105'
                    }`}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            {/* Emoji Selection */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                <Smile size={13} className="text-indigo-400" />
                <span>스티커/이모지 추가 (선택)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((emo) => (
                  <button
                    key={emo}
                    type="button"
                    onClick={() => setSelectedEmoji(selectedEmoji === emo ? '' : emo)}
                    className={`w-9 h-9 text-lg rounded-xl flex items-center justify-center transition-all ${
                      selectedEmoji === emo
                        ? 'bg-indigo-500 text-white scale-110 shadow-md border-indigo-500'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-850'
                    }`}
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3.5 rounded-xl hover:shadow-lg hover:shadow-indigo-500/25 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 text-sm mt-2"
            >
              {loading ? (
                <span className="border-2 border-white/30 border-t-white rounded-full w-5 h-5 animate-spin"></span>
              ) : (
                <>
                  <Send size={15} />
                  <span>소중한 마음 보드에 부착하기</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Real-time Interactive Post-it Card Preview */}
        <div className="hidden md:flex flex-col items-center justify-center">
          <div className="text-center mb-4">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-lg">
              실시간 포스트잇 미 미리보기
            </span>
          </div>

          {/* Interactive Live Postit Preview */}
          <div
            style={{
              backgroundColor: selectedColor,
              color: textColor,
              transform: 'rotate(-2deg)',
            }}
            className="w-64 h-64 p-6 rounded-2xl postit-shadow border border-black/5 relative flex flex-col justify-between transition-all duration-300 scale-105"
          >
            {/* Remove pin dot decorator */}
            <div className="absolute top-2 right-2 w-5 h-5 rounded-full text-black/10 flex items-center justify-center font-bold text-xs select-none">
              📌
            </div>

            <div className="space-y-2 mt-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-60 border-b border-black/5 pb-1 line-clamp-1">
                {nickname.trim() || '작성자 닉네임'}
              </div>
              <p className="text-xs font-semibold leading-relaxed break-all whitespace-pre-wrap line-clamp-6">
                {content.trim() || '보드에 남기고 싶은 축하나 감사 메시지를 왼쪽에 입력해 보세요. 실시간 미리보기로 포스트잇 스킨을 확인할 수 있습니다!'}
              </p>
            </div>

            {/* Bottom Section */}
            <div className="flex justify-between items-end">
              {/* Optional Emoji Stamped */}
              <div className="text-2xl animate-bounce">
                {selectedEmoji}
              </div>
              
              {/* Paper Fold effect */}
              <div
                className="w-5 h-5 rounded-tl-lg bg-black/10"
                style={{
                  clipPath: 'polygon(100% 0, 0 100%, 100% 100%)',
                }}
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default WritePostItPage;
