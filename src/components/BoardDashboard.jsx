import React, { useState, useEffect } from 'react';
import { Plus, LayoutGrid, Heart, Calendar, LogOut, ArrowRight, RefreshCw, X, Palette, HelpCircle, Sparkles } from 'lucide-react';

const PRESET_BG_COLORS = [
  { name: '다크 바이올렛', value: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)' },
  { name: '딥 시 블루', value: 'linear-gradient(135deg, #020617 0%, #0f172a 50%, #172554 100%)' },
  { name: '미드나잇 로즈', value: 'linear-gradient(135deg, #090514 0%, #180828 50%, #2e081c 100%)' },
  { name: '네온 에메랄드', value: 'linear-gradient(135deg, #020617 0%, #064e3b 100%)' },
];

const THEME_OPTIONS = [
  { name: '기본 (Default)', value: 'default' },
  { name: '블루프린트 Grid', value: 'blueprint' },
  { name: '네온 글로우', value: 'neon' },
];

function BoardDashboard({ supabase, session, onDisconnect, onSelectBoard }) {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // Create Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bgColor, setBgColor] = useState(PRESET_BG_COLORS[0].value);
  const [theme, setTheme] = useState(THEME_OPTIONS[0].value);
  const [createLoading, setCreateLoading] = useState(false);

  const fetchBoards = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('boards')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBoards(data || []);
    } catch (err) {
      console.error('보드 목록 불러오기 실패:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoards();
  }, []);

  const generateSlug = (titleText) => {
    const cleanTitle = titleText
      .toLowerCase()
      .replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 7);
    return cleanTitle ? `${cleanTitle}-${randomSuffix}` : randomSuffix;
  };

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setCreateLoading(true);
    try {
      const newBoard = {
        title: title.trim(),
        description: description.trim(),
        background_color: bgColor,
        theme: theme,
        slug: generateSlug(title),
        creator_id: session?.user?.id || null
      };

      const { data, error } = await supabase
        .from('boards')
        .insert([newBoard])
        .select();

      if (error) throw error;

      setIsCreateModalOpen(false);
      setTitle('');
      setDescription('');
      setBgColor(PRESET_BG_COLORS[0].value);
      setTheme(THEME_OPTIONS[0].value);
      fetchBoards();

      // Automatically enter the board if created successfully
      if (data && data[0]) {
        onSelectBoard(data[0]);
      }
    } catch (err) {
      alert(`롤링페이퍼 방 생성 중 에러가 발생했습니다: ${err.message}`);
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-slate-950 text-slate-100 neon-glow flex flex-col overflow-y-auto selection:bg-indigo-500/30">
      
      {/* Top Header */}
      <header className="glass-panel sticky top-0 h-16 shrink-0 flex items-center justify-between px-6 z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <Heart size={22} className="text-rose-500 fill-rose-500 animate-pulse" />
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-200 via-slate-100 to-indigo-100 bg-clip-text text-transparent">
            디지털 롤링페이퍼 보드 대시보드
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {session?.user?.email && (
            <div className="hidden sm:flex items-center gap-2 bg-slate-900/60 border border-slate-800/80 px-3 py-1.5 rounded-xl text-xs text-slate-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-semibold text-slate-400">{session.user.email}</span>
            </div>
          )}
          
          <button
            onClick={fetchBoards}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-all duration-150"
            title="새로고침"
          >
            <RefreshCw size={18} />
          </button>
          
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-150 active:scale-95 shadow-lg shadow-indigo-500/25"
          >
            <Plus size={16} />
            새 보드 개설하기
          </button>

          <button
            onClick={onDisconnect}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-sm font-semibold px-4 py-2 rounded-xl border border-slate-800 transition-all duration-150 active:scale-95"
          >
            <LogOut size={16} />
            로그아웃
          </button>
        </div>
      </header>

      {/* Main Grid View */}
      <main className="max-w-6xl w-full mx-auto px-6 py-10 grow flex flex-col">
        
        {/* Banner Section */}
        <div className="glass-panel rounded-3xl p-8 mb-10 bg-gradient-to-r from-indigo-950/20 via-slate-900/40 to-indigo-950/10 border border-slate-800/80 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex gap-1.5 items-center px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold border border-indigo-500/20">
              <Sparkles size={13} />
              <span>실시간 동기화 포스트잇 캔버스</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-200 via-slate-100 to-indigo-200 bg-clip-text text-transparent">
              당신의 마음을 특별한 보드에 남겨보세요
            </h2>
            <p className="text-slate-400 text-sm max-w-xl leading-relaxed">
              새로운 보드를 만들고 링크를 공유해 친구, 동료들과 실시간으로 감동어린 롤링페이퍼를 꾸밀 수 있습니다.
            </p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 bg-[#0033A0] hover:bg-[#002280] text-[#D7D2CB] font-bold px-6 py-3.5 rounded-2xl transition-all duration-150 active:scale-[0.98] shadow-md shadow-blue-900/20 whitespace-nowrap"
          >
            <span>롤링페이퍼 바로 개설하기</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Dashboard Content */}
        {loading ? (
          <div className="grow flex flex-col items-center justify-center py-20">
            <div className="border-4 border-indigo-500/20 border-t-indigo-500 rounded-full w-12 h-12 animate-spin mb-4"></div>
            <p className="text-slate-400 text-sm font-semibold">보드 목록을 안전하게 불러오고 있습니다...</p>
          </div>
        ) : boards.length === 0 ? (
          <div className="glass-panel grow rounded-3xl p-16 text-center flex flex-col items-center justify-center border border-slate-850/60 shadow-inner min-h-[300px]">
            <LayoutGrid size={48} className="text-slate-600 mb-4 animate-pulse" />
            <h3 className="text-lg font-bold text-slate-350">생성된 롤링페이퍼 보드가 없습니다.</h3>
            <p className="text-slate-500 text-xs mt-1.5 max-w-sm leading-relaxed mb-6">
              첫 번째 롤링페이퍼 방을 개설하여 소중한 지인에게 따뜻한 메시지를 받을 준비를 해보세요!
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all duration-150 active:scale-95"
            >
              <Plus size={16} />
              첫 보드 개설하기
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <LayoutGrid size={16} className="text-indigo-400" />
                전체 보드 목록 ({boards.length})
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {boards.map((board) => (
                <div
                  key={board.id}
                  onClick={() => onSelectBoard(board)}
                  className="glass-panel group rounded-3xl p-6 border border-slate-800/80 hover:border-indigo-500/40 hover:shadow-indigo-950/15 cursor-pointer shadow-lg hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex flex-col h-48 bg-slate-900/35 relative overflow-hidden"
                >
                  {/* Color strip decorator */}
                  <div
                    className="absolute top-0 left-0 right-0 h-1.5 opacity-80 group-hover:opacity-100 transition-opacity"
                    style={{ background: board.background_color }}
                  ></div>

                  <div className="grow space-y-2 mt-1">
                    <h4 className="text-lg font-bold text-slate-100 group-hover:text-indigo-300 transition-colors line-clamp-1">
                      {board.title}
                    </h4>
                    <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed">
                      {board.description || '이 롤링페이퍼 보드에 대한 설명이 없습니다.'}
                    </p>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between border-t border-slate-800/60 pt-3 mt-3 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      {new Date(board.created_at).toLocaleDateString('ko-KR', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <span className="group-hover:text-indigo-400 transition-colors font-semibold flex items-center gap-0.5">
                      입장하기 <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 4. Write Modal Dialog (shadcn/ui style overlay) */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fade-in">
          <div className="absolute inset-0" onClick={() => setIsCreateModalOpen(false)}></div>
          
          <div className="glass-panel w-full max-w-md rounded-3xl p-8 shadow-2xl animate-scale-in relative z-10 bg-slate-950/90 text-slate-100 border border-slate-800/80">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-200 p-1 rounded-full hover:bg-slate-900 transition-all duration-150"
            >
              <X size={20} />
            </button>

            <div className="text-center mb-6 mt-1">
              <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-3.5">
                <Palette size={24} />
              </div>
              <h3 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-200 to-slate-200 bg-clip-text text-transparent">
                새 롤링페이퍼 보드 만들기
              </h3>
              <p className="text-slate-400 text-xs mt-1">
                기억에 남을 롤링페이퍼 테마와 방 이름을 정해보세요
              </p>
            </div>

            <form onSubmit={handleCreateBoard} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                  보드 방 제목 (Title) *
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 민수야 생일 축하해! / OO팀 수고하셨습니다"
                  required
                  className="w-full bg-slate-900 border border-slate-800/80 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                  설명 또는 공지 (Description)
                </label>
                <textarea
                  maxLength={150}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="방문하는 사람들에게 보여 줄 간단한 설명을 적어보세요."
                  rows={3}
                  className="w-full bg-slate-900 border border-slate-800/80 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 resize-none placeholder:text-slate-500"
                />
              </div>

              {/* Color options */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-2 uppercase tracking-wide">
                  배경 스타일 프리셋
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_BG_COLORS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setBgColor(preset.value)}
                      style={{ background: preset.value }}
                      className={`h-11 rounded-xl border-2 transition-all text-[11px] font-medium flex items-center justify-center ${
                        bgColor === preset.value
                          ? 'border-indigo-500 scale-102 text-white shadow-lg'
                          : 'border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme option */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">
                  디자인 테마 스킨
                </label>
                <div className="flex gap-2">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTheme(opt.value)}
                      className={`flex-1 py-2 rounded-xl border text-xs font-semibold transition-all ${
                        theme === opt.value
                          ? 'bg-indigo-500 border-indigo-500 text-white shadow-md'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {opt.name}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={createLoading}
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3.5 rounded-xl hover:shadow-lg hover:shadow-indigo-500/25 transition-all duration-150 active:scale-[0.98] mt-3"
              >
                {createLoading ? (
                  <span className="border-2 border-white/30 border-t-white rounded-full w-5 h-5 animate-spin"></span>
                ) : (
                  <span>롤링페이퍼 방 개설 완료</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BoardDashboard;
