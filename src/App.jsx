import React, { useState, useEffect } from 'react';
import { supabase as defaultSupabase, createSupabaseClient } from './supabaseClient';
import { Database, ShieldAlert, Sparkles } from 'lucide-react';
import CanvasBoard from './components/CanvasBoard';
import Auth from './components/Auth';
import BoardDashboard from './components/BoardDashboard';
import WritePostItPage from './components/WritePostItPage';

function App() {
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [supabaseClient, setSupabaseClient] = useState(null);
  const [session, setSession] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeBoard, setActiveBoard] = useState(null);
  const [activeView, setActiveView] = useState('board'); // 'board' | 'write'

  const checkUrlForBoard = async (client) => {
    if (!client) return;
    const path = window.location.pathname;
    let slug = null;
    let isWrite = false;

    if (path.startsWith('/board/')) {
      const parts = path.split('/board/')[1].split('/');
      slug = parts[0];
      if (parts[1] === 'write') {
        isWrite = true;
      }
    }
    if (!slug) {
      const params = new URLSearchParams(window.location.search);
      slug = params.get('board');
      if (params.get('view') === 'write') {
        isWrite = true;
      }
    }

    if (slug) {
      try {
        const { data, error } = await client
          .from('boards')
          .select('*')
          .eq('slug', slug)
          .single();
        if (error) throw error;
        if (data) {
          setActiveBoard(data);
          setActiveView(isWrite ? 'write' : 'board');
        }
      } catch (err) {
        console.error('URL 슬러그로 보드 정보 로드 실패:', err.message);
      }
    } else {
      setActiveBoard(null);
      setActiveView('board');
    }
  };

  useEffect(() => {
    // 1. Check if default client is initialized via environment variables
    if (defaultSupabase) {
      setSupabaseClient(defaultSupabase);
      setIsConnected(true);
      checkUrlForBoard(defaultSupabase);
      const unsubscribe = setupAuthListener(defaultSupabase);
      return () => {
        if (unsubscribe && typeof unsubscribe === 'function') unsubscribe();
      };
    } else {
      // 2. Try loading manually input keys from localStorage
      const savedUrl = localStorage.getItem('supabase_test_url');
      const savedKey = localStorage.getItem('supabase_test_key');
      if (savedUrl && savedKey) {
        setSupabaseUrl(savedUrl);
        setSupabaseKey(savedKey);
        connectSupabase(savedUrl, savedKey);
      } else {
        setAuthLoading(false);
      }
    }
  }, []);

  // Update browser URL based on activeBoard and activeView state
  useEffect(() => {
    if (activeBoard) {
      const suffix = activeView === 'write' ? '/write' : '';
      const targetPath = `/board/${activeBoard.slug}${suffix}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    } else {
      if (isConnected && window.location.pathname !== '/') {
        window.history.pushState(null, '', '/');
      }
    }
  }, [activeBoard, activeView, isConnected]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      if (supabaseClient) {
        checkUrlForBoard(supabaseClient);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [supabaseClient]);

  const setupAuthListener = (client) => {
    setAuthLoading(true);
    
    // Retrieve initial session state
    client.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    }).catch((err) => {
      console.error('Session retrieval error:', err.message);
      setAuthLoading(false);
    });

    // Listen to realtime auth events
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setAuthLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  };

  const connectSupabase = async (url, key) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const client = createSupabaseClient(url, key);
      
      // Simple verification of connectivity by checking auth status
      await client.auth.getSession();

      localStorage.setItem('supabase_test_url', url);
      localStorage.setItem('supabase_test_key', key);
      setSupabaseClient(client);
      setIsConnected(true);
      
      setupAuthListener(client);
      checkUrlForBoard(client);
    } catch (err) {
      setErrorMsg(err.message || 'Supabase 연결에 실패했습니다. 테이블명 및 API Key 설정을 확인하세요.');
      setIsConnected(false);
      setSupabaseClient(null);
      setAuthLoading(false);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = (e) => {
    e.preventDefault();
    if (supabaseUrl && supabaseKey) {
      connectSupabase(supabaseUrl.trim(), supabaseKey.trim());
    }
  };

  const handleDisconnect = async () => {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
    localStorage.removeItem('supabase_test_url');
    localStorage.removeItem('supabase_test_key');
    setIsConnected(false);
    setSupabaseClient(null);
    setSession(null);
    setActiveBoard(null);
  };

  // Rendering conditions
  if (authLoading) {
    return (
      <div class="min-h-screen neon-glow flex flex-col justify-center items-center p-4">
        <div class="text-center">
          <div class="border-4 border-indigo-500/20 border-t-indigo-500 rounded-full w-12 h-12 animate-spin mb-4 mx-auto"></div>
          <p class="text-slate-400 text-sm font-medium">계정 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (isConnected && supabaseClient) {
    if (activeBoard) {
      if (activeView === 'write') {
        if (!session) {
          return (
            <Auth 
              supabase={supabaseClient} 
              onAuthSuccess={(sess) => setSession(sess)} 
            />
          );
        }
        return (
          <WritePostItPage
            supabase={supabaseClient}
            session={session}
            board={activeBoard}
            onNavigateToBoard={() => setActiveView('board')}
            onBackToDashboard={() => {
              setActiveBoard(null);
              setActiveView('board');
            }}
          />
        );
      }

      return (
        <CanvasBoard 
          supabase={supabaseClient}
          session={session}
          board={activeBoard}
          onNavigateToWrite={() => setActiveView('write')}
          onBack={() => {
            setActiveBoard(null);
            setActiveView('board');
          }}
          onDisconnect={handleDisconnect} 
        />
      );
    }

    if (!session) {
      return (
        <Auth 
          supabase={supabaseClient} 
          onAuthSuccess={(sess) => setSession(sess)} 
        />
      );
    }

    return (
      <BoardDashboard 
        supabase={supabaseClient}
        session={session}
        onDisconnect={handleDisconnect}
        onSelectBoard={(board) => setActiveBoard(board)}
      />
    );
  }

  // Not connected (manual configuration form)
  return (
    <div class="min-h-screen neon-glow flex flex-col justify-center items-center p-4">
      <div class="max-w-md w-full glass-panel rounded-3xl p-8 shadow-2xl transition-all duration-300 hover:border-slate-700 hover:shadow-indigo-950/20 hover:shadow-2xl">
        <div class="text-center mb-8">
          <div class="inline-flex p-3 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-3">
            <Sparkles size={28} />
          </div>
          <h1 class="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-rose-400 bg-clip-text text-transparent">
            디지털 롤링페이퍼
          </h1>
          <p class="text-slate-400 text-sm mt-1">로그인 및 실시간 포스트잇 드래그 캔버스</p>
        </div>

        <form onSubmit={handleConnect} class="space-y-5">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              placeholder="https://your-project.supabase.co"
              required
              class="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Supabase Anon Key
            </label>
            <input
              type="password"
              value={supabaseKey}
              onChange={(e) => setSupabaseKey(e.target.value)}
              placeholder="your-anon-api-key"
              required
              class="w-full bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
            />
          </div>

          {errorMsg && (
            <div class="flex items-start gap-2 text-rose-400 bg-rose-500/5 border border-rose-500/10 rounded-xl p-4 text-xs">
              <ShieldAlert size={16} class="shrink-0 mt-0.5" />
              <div>
                <p class="font-semibold">연결 에러</p>
                <p class="opacity-90">{errorMsg}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            class="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white font-semibold py-3.5 rounded-xl hover:from-indigo-600 hover:to-indigo-700 active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-indigo-500/25"
          >
            {loading ? (
              <span class="border-2 border-white/30 border-t-white rounded-full w-5 h-5 animate-spin"></span>
            ) : (
              <>
                <Database size={18} />
                데이터베이스 연결 및 시작
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
