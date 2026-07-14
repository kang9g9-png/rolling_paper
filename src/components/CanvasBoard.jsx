import React, { useState, useEffect, useRef } from 'react';
import { LogOut, Plus, RefreshCw, X, HelpCircle, Heart, LogIn, ArrowLeft } from 'lucide-react';
import PostItCard from './PostItCard';
import LoginModal from './LoginModal';

const PASTEL_COLORS = [
  { name: '노란색', value: '#FEF08A', text: '#854D0E' },
  { name: '초록색', value: '#BBF7D0', text: '#166534' },
  { name: '파란색', value: '#BAE6FD', text: '#075985' },
  { name: '분홍색', value: '#FBCFE8', text: '#9D174D' },
  { name: '보라색', value: '#E9D5FF', text: '#6B21A8' },
];

function CanvasBoard({ supabase, session, board, onNavigateToWrite, onBack, onDisconnect }) {
  const [messages, setMessages] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [nickname, setNickname] = useState('');
  const [content, setContent] = useState('');
  const [selectedColor, setSelectedColor] = useState(PASTEL_COLORS[0].value);
  const [activeDragId, setActiveDragId] = useState(null);
  
  const boardRef = useRef(null);

  // 1. Initial Load
  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('board_id', board.id);
      
      if (error) throw error;
      
      // DB 스펙 -> 프론트엔드 모델 매핑
      const mapped = (data || []).map((m) => ({
        id: m.id,
        board_id: m.board_id,
        nickname: m.sender,
        content: m.content,
        color: m.bg_color,
        x: parseFloat(m.x_position),
        y: parseFloat(m.y_position),
        rotation: m.z_index,
        writer_id: m.writer_id
      }));
      setMessages(mapped);
    } catch (err) {
      console.error('메시지 로드 에러:', err.message);
    }
  };

  useEffect(() => {
    fetchMessages();

    // 2. Setup Realtime Subscription
    const channel = supabase
      .channel(`messages_realtime_${board.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `board_id=eq.${board.id}` },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          
          setMessages((prev) => {
            if (eventType === 'INSERT') {
              const mappedRecord = {
                id: newRecord.id,
                board_id: newRecord.board_id,
                nickname: newRecord.sender,
                content: newRecord.content,
                color: newRecord.bg_color,
                x: parseFloat(newRecord.x_position),
                y: parseFloat(newRecord.y_position),
                rotation: newRecord.z_index,
                writer_id: newRecord.writer_id
              };
              if (prev.some((m) => m.id === mappedRecord.id)) return prev;
              return [...prev, mappedRecord];
            }
            
            if (eventType === 'UPDATE') {
              const mappedRecord = {
                id: newRecord.id,
                board_id: newRecord.board_id,
                nickname: newRecord.sender,
                content: newRecord.content,
                color: newRecord.bg_color,
                x: parseFloat(newRecord.x_position),
                y: parseFloat(newRecord.y_position),
                rotation: newRecord.z_index,
                writer_id: newRecord.writer_id
              };
              return prev.map((m) => {
                if (m.id === mappedRecord.id) {
                  if (activeDragId === mappedRecord.id) {
                    return { ...m, content: mappedRecord.content, nickname: mappedRecord.nickname, color: mappedRecord.color, rotation: mappedRecord.rotation };
                  }
                  return mappedRecord;
                }
                return m;
              });
            }
            
            if (eventType === 'DELETE') {
              return prev.filter((m) => m.id !== oldRecord.id);
            }
            
            return prev;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeDragId, board.id]);

  // 3. Post a new message
  const handleAddPostIt = async (e) => {
    e.preventDefault();
    if (!nickname.trim() || !content.trim()) return;

    // Centered random starting coordinate inside the boundary limit (20% to 60%)
    const startX = 20 + Math.random() * 40;
    const startY = 20 + Math.random() * 40;
    // Rotation angle between -6deg to +6deg
    const rotation = Math.floor(Math.random() * 13) - 6;

    const colorMap = {
      '#FEF08A': '#854D0E',
      '#BBF7D0': '#166534',
      '#BAE6FD': '#075985',
      '#FBCFE8': '#9D174D',
      '#E9D5FF': '#6B21A8',
    };
    const textColor = colorMap[selectedColor] || '#000000';

    const newRecord = {
      board_id: board.id,
      content: content.trim(),
      sender: nickname.trim(),
      bg_color: selectedColor,
      text_color: textColor,
      x_position: parseFloat(startX.toFixed(2)),
      y_position: parseFloat(startY.toFixed(2)),
      z_index: rotation,
      writer_id: session?.user?.id || null
    };

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([newRecord])
        .select();

      if (error) throw error;

      setIsModalOpen(false);
      setContent('');
      
      if (data && data[0]) {
        const m = data[0];
        const mappedRecord = {
          id: m.id,
          board_id: m.board_id,
          nickname: m.sender,
          content: m.content,
          color: m.bg_color,
          x: parseFloat(m.x_position),
          y: parseFloat(m.y_position),
          rotation: m.z_index,
          writer_id: m.writer_id
        };
        setMessages((prev) => {
          if (prev.some((msg) => msg.id === mappedRecord.id)) return prev;
          return [...prev, mappedRecord];
        });
      }
    } catch (err) {
      alert(`메시지 등록 실패: ${err.message}`);
    }
  };

  return (
    <div 
      style={{ background: board.background_color || '#020617' }}
      className="h-screen w-screen flex flex-col blueprint-grid overflow-hidden select-none"
    >
      {/* Upper Navigation Header */}
      <header class="glass-panel h-16 shrink-0 flex items-center justify-between px-6 z-10">
        <div class="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-350 hover:text-slate-200 border border-slate-800/80 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-150 active:scale-95 shadow-sm"
            title="대시보드로 돌아가기"
          >
            <ArrowLeft size={14} />
            <span>대시보드</span>
          </button>
          <div className="h-6 w-[1px] bg-slate-800/80"></div>
          <Heart size={20} class="text-rose-500 fill-rose-500 animate-pulse" />
          <h1 class="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-200 to-slate-200 bg-clip-text text-transparent">
            {board.title}
          </h1>
          <span class="hidden md:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            Realtime Active
          </span>
        </div>

        <div class="flex items-center gap-3">
          {session?.user?.email && (
            <div class="hidden sm:flex items-center gap-2 bg-slate-900/60 border border-slate-800/80 px-3 py-1.5 rounded-xl text-xs text-slate-300">
              <span class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span class="font-medium text-slate-400">{session.user.email}</span>
            </div>
          )}
          
          <button
            onClick={fetchMessages}
            class="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-all duration-150"
            title="새로고침"
          >
            <RefreshCw size={18} />
          </button>
          <button
            onClick={() => {
              if (session) {
                onNavigateToWrite();
              } else {
                setShowLoginModal(true);
              }
            }}
            class="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-150 active:scale-95 shadow-lg shadow-indigo-500/20"
          >
            <Plus size={16} />
            포스트잇 붙이기
          </button>

          {session ? (
            <button
              onClick={onDisconnect}
              class="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-sm font-semibold px-4 py-2 rounded-xl border border-slate-800 transition-all duration-150 active:scale-95"
            >
              <LogOut size={16} />
              {localStorage.getItem('supabase_test_url') ? '로그아웃 및 연결 해제' : '로그아웃'}
            </button>
          ) : (
            <div class="flex items-center gap-2">
              <button
                onClick={() => setShowLoginModal(true)}
                style={{ backgroundColor: '#0033A0', color: '#D7D2CB' }}
                class="flex items-center gap-1.5 hover:opacity-90 text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-150 active:scale-95 shadow-md shadow-blue-900/25"
              >
                <LogIn size={16} />
                로그인
              </button>
              {localStorage.getItem('supabase_test_url') && (
                <button
                  onClick={onDisconnect}
                  class="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs px-2.5 py-2 rounded-xl border border-slate-800 transition-all duration-150 active:scale-95"
                  title="연결 해제"
                >
                  연결 해제
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Interactive Main Wall Board */}
      <main 
        ref={boardRef} 
        class="grow relative overflow-hidden p-6"
      >
        <div class="absolute bottom-4 left-6 z-10 flex items-center gap-1 text-[11px] text-slate-500 bg-slate-900/40 px-3 py-1.5 rounded-lg border border-slate-900">
          <HelpCircle size={12} />
          <span>마우스로 포스트잇을 잡고 화면 내에 원하는 곳으로 끌어서 이동해 보세요!</span>
        </div>

        {messages.length === 0 ? (
          <div class="absolute inset-0 flex flex-col justify-center items-center pointer-events-none">
            <p class="text-slate-500 text-sm mb-2 font-medium">벽에 부착된 포스트잇이 없습니다.</p>
            <p class="text-slate-600 text-xs">상단의 '포스트잇 붙이기' 버튼을 눌러 첫 메시지를 남겨보세요!</p>
          </div>
        ) : (
          messages.map((message) => (
            <PostItCard
              key={message.id}
              message={message}
              supabase={supabase}
              session={session}
              boardRef={boardRef}
              activeDragId={activeDragId}
              setActiveDragId={setActiveDragId}
            />
          ))
        )}
      </main>

      {/* 4. Write Modal Dialog */}
      {isModalOpen && (
        <div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fade-in">
          <div class="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl animate-scale-in relative">
            <button
              onClick={() => setIsModalOpen(false)}
              class="absolute top-4 right-4 text-slate-400 hover:text-slate-200"
            >
              <X size={20} />
            </button>

            <h2 class="text-xl font-bold mb-4 bg-gradient-to-r from-indigo-200 to-slate-200 bg-clip-text text-transparent">
              새 포스트잇 메모 작성
            </h2>

            <form onSubmit={handleAddPostIt} class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                  닉네임 (Nickname)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="닉네임을 입력하세요 (최대 15자)"
                  required
                  class="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                  메시지 내용 (Content)
                </label>
                <textarea
                  maxLength={120}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="전하고 싶은 메시지를 입력하세요 (최대 120자)"
                  required
                  rows={4}
                  class="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 resize-none"
                />
              </div>

              {/* Color selection circles */}
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">
                  포스트잇 색상 선택
                </label>
                <div class="flex gap-3">
                  {PASTEL_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setSelectedColor(c.value)}
                      style={{ backgroundColor: c.value }}
                      class={`w-8 h-8 rounded-full border-2 transition-all duration-150 ${
                        selectedColor === c.value 
                          ? 'border-indigo-500 scale-110 shadow-lg shadow-indigo-500/20' 
                          : 'border-slate-800/20 hover:scale-105'
                      }`}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                class="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-semibold py-3 rounded-xl hover:shadow-lg hover:shadow-indigo-500/20 transition-all duration-150 active:scale-[0.98]"
              >
                메모 붙이기
              </button>
            </form>
          </div>
        </div>
      )}

      {showLoginModal && (
        <LoginModal
          supabase={supabase}
          onClose={() => setShowLoginModal(false)}
          onLoginSuccess={() => {
            setShowLoginModal(false);
            onNavigateToWrite();
          }}
        />
      )}
    </div>
  );
}

export default CanvasBoard;
