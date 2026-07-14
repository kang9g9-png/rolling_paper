import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, X, AlertCircle, CheckCircle } from 'lucide-react';
import { RiKakaoTalkFill } from 'react-icons/ri';
import { SiNaver } from 'react-icons/si';
import { FcGoogle } from 'react-icons/fc';
import { signIn, signUp, validateEmail, validatePassword } from '../lib/auth';

function LoginModal({ supabase, onClose, onLoginSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const validateForm = () => {
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('이메일과 비밀번호를 모두 입력해주세요.');
      return false;
    }
    if (!validateEmail(email)) {
      setErrorMsg('올바른 이메일 형식이 아닙니다.');
      return false;
    }
    if (!validatePassword(password)) {
      setErrorMsg('비밀번호는 최소 6자 이상이어야 합니다.');
      return false;
    }
    if (isSignUp && password !== confirmPassword) {
      setErrorMsg('비밀번호가 일치하지 않습니다.');
      return false;
    }
    return true;
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignUp) {
        const { data } = await signUp(email, password, supabase);
        if (data?.user && data?.session === null) {
          setSuccessMsg('회원가입이 완료되었습니다! 이메일 인증 링크를 확인해주세요.');
          setEmail('');
          setPassword('');
          setConfirmPassword('');
        } else if (data?.session) {
          setSuccessMsg('회원가입 및 로그인이 완료되었습니다!');
          if (onLoginSuccess) onLoginSuccess(data.session);
          setTimeout(() => onClose(), 1500);
        }
      } else {
        const { data } = await signIn(email, password, supabase);
        if (data?.session) {
          setSuccessMsg('로그인에 성공했습니다!');
          if (onLoginSuccess) onLoginSuccess(data.session);
          setTimeout(() => onClose(), 1000);
        }
      }
    } catch (err) {
      setErrorMsg(err.message || '인증 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    setErrorMsg('');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(`${provider} 로그인 중 오류가 발생했습니다: ${err.message}`);
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setErrorMsg('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex justify-center items-center p-4 z-50 animate-fade-in">
      {/* Backdrop Close Click */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Modal Dialog Content Container (shadcn/ui inspired style) */}
      <div className="glass-panel w-full max-w-md rounded-3xl p-8 shadow-2xl border border-slate-800/80 animate-scale-in relative z-10 bg-slate-950/90 text-slate-100">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-900/60 transition-all duration-150"
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6 mt-2">
          <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-200 via-slate-100 to-indigo-100 bg-clip-text text-transparent">
            로그인하고 마음을 남겨보세요
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
            {isSignUp ? '간편한 이메일 입력으로 롤링페이퍼 계정을 만드세요' : '로그인 후 보드에 자유롭게 메시지를 부착해 보세요'}
          </p>
        </div>

        {/* Social Logins - Familiar layout for Korean users */}
        <div className="space-y-2.5 mb-6">
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800/60"></div>
            <span className="flex-shrink mx-4 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              간편 SNS 로그인
            </span>
            <div className="flex-grow border-t border-slate-800/60"></div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {/* Kakao Login */}
            <button
              type="button"
              onClick={() => handleSocialLogin('kakao')}
              className="w-full flex items-center justify-center gap-2.5 bg-[#FEE500] hover:bg-[#F3DA00] text-[#191919] font-semibold py-3 rounded-xl transition-all duration-150 active:scale-[0.98] shadow-sm text-sm"
            >
              <RiKakaoTalkFill size={19} className="text-[#191919]" />
              <span>카카오로 시작하기</span>
            </button>

            {/* Naver Login */}
            <button
              type="button"
              onClick={() => handleSocialLogin('naver')}
              className="w-full flex items-center justify-center gap-2.5 bg-[#03C75A] hover:bg-[#02b350] text-white font-semibold py-3 rounded-xl transition-all duration-150 active:scale-[0.98] shadow-sm text-sm"
            >
              <SiNaver size={14} className="text-white" />
              <span>네이버로 시작하기</span>
            </button>

            {/* Google Login */}
            <button
              type="button"
              onClick={() => handleSocialLogin('google')}
              className="w-full flex items-center justify-center gap-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold py-3 rounded-xl border border-slate-800 transition-all duration-150 active:scale-[0.98] shadow-sm text-sm"
            >
              <FcGoogle size={18} />
              <span>Google로 시작하기</span>
            </button>
          </div>
        </div>

        <div className="relative flex py-1 items-center mb-5">
          <div className="flex-grow border-t border-slate-800/60"></div>
          <span className="flex-shrink mx-4 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            이메일 계정 사용
          </span>
          <div className="flex-grow border-t border-slate-800/60"></div>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 pointer-events-none">
                <Mail size={16} />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="이메일 주소"
                required
                className="w-full bg-slate-900/60 border border-slate-800/80 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 pointer-events-none">
                <Lock size={16} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호 (6자 이상)"
                required
                className="w-full bg-slate-900/60 border border-slate-800/80 rounded-xl pl-10 pr-10 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {isSignUp && (
            <div className="animate-fade-in">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 pointer-events-none">
                  <Lock size={16} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="비밀번호 확인"
                  required
                  className="w-full bg-slate-900/60 border border-slate-800/80 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-200 placeholder:text-slate-500"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 text-rose-400 bg-rose-500/5 border border-rose-500/10 rounded-xl p-3.5 text-xs">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3.5 text-xs">
              <CheckCircle size={15} className="shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Primary Action Button: bg #0033A0, text #D7D2CB, label "바로 가입하기" */}
          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: '#0033A0', color: '#D7D2CB' }}
            className="w-full flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none shadow-md shadow-blue-900/20 text-sm"
          >
            {loading ? (
              <span className="border-2 border-slate-300/30 border-t-slate-200 rounded-full w-5 h-5 animate-spin"></span>
            ) : (
              <span>바로 가입하기</span>
            )}
          </button>
        </form>

        {/* Mode Toggle Button */}
        <div className="mt-5 text-center">
          <button
            onClick={toggleMode}
            type="button"
            className="text-xs font-semibold text-slate-400 hover:text-indigo-400 transition-colors duration-150 underline decoration-indigo-500/30 underline-offset-4"
          >
            {isSignUp ? '이미 계정이 있으신가요? 로그인 화면으로' : '이메일 주소로 바로 가입하기'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginModal;
