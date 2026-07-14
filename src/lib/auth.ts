import { supabase as defaultSupabase } from '../supabaseClient';
import { SupabaseClient, AuthResponse } from '@supabase/supabase-js';

// Get active Supabase client (fallback to default client if not explicitly passed)
const getClient = (customClient?: SupabaseClient): SupabaseClient => {
  const client = customClient || defaultSupabase;
  if (!client) {
    throw new Error('Supabase client is not initialized. Please check your environment variables or connection settings.');
  }
  return client;
};

/**
 * 1. 이메일 정규식 유효성 검사 (클라이언트 사이드 1차 방어선)
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * 2. 비밀번호 보안 정책 유효성 검사
 * - @Feature_Specs_Board.md 명세에 따른 최소 6자 이상 필수 조건 충족
 */
export const validatePassword = (password: string): boolean => {
  return password.length >= 6;
};

/**
 * 3. 회원가입 (Sign Up) 함수
 * - 입력 필드 검증 및 보안 에러 핸들링 탑재
 */
export const signUp = async (
  email: string,
  password: string,
  customClient?: SupabaseClient
): Promise<AuthResponse> => {
  const client = getClient(customClient);
  const trimmedEmail = email.trim();

  // 1차 입력 검증
  if (!validateEmail(trimmedEmail)) {
    throw new Error('올바른 이메일 형식이 아닙니다.');
  }
  if (!validatePassword(password)) {
    throw new Error('비밀번호는 최소 6자 이상이어야 합니다.');
  }

  try {
    const response = await client.auth.signUp({
      email: trimmedEmail,
      password: password,
      options: {
        // 보안 권장사항: 이메일 가입 시 확인 이메일 발송 여부는 Supabase 콘솔 정책을 따름
        emailRedirectTo: window.location.origin,
      }
    });

    if (response.error) {
      throw response.error;
    }

    return response;
  } catch (error: any) {
    // 보안 엔지니어 관점: 에러 메시지를 정제하여 민감한 시스템 정보 노출 방지
    console.error('[Security Auth Log] Sign up failure:', error.message || error);
    
    if (error.message === 'User already registered') {
      throw new Error('이미 등록된 이메일 주소입니다.');
    }
    
    throw new Error(error.message || '회원가입 처리 중 오류가 발생했습니다.');
  }
};

/**
 * 4. 이메일 로그인 (Sign In) 함수
 * - 이메일 아이디 로그인을 메인으로 사용
 */
export const signIn = async (
  email: string,
  password: string,
  customClient?: SupabaseClient
): Promise<AuthResponse> => {
  const client = getClient(customClient);
  const trimmedEmail = email.trim();

  // 1차 입력 검증
  if (!trimmedEmail || !password) {
    throw new Error('이메일과 비밀번호를 모두 입력해 주세요.');
  }

  try {
    const response = await client.auth.signInWithPassword({
      email: trimmedEmail,
      password: password,
    });

    if (response.error) {
      throw response.error;
    }

    return response;
  } catch (error: any) {
    console.error('[Security Auth Log] Sign in failure:', error.message || error);
    
    // 보안 엔지니어 관점: '존재하지 않는 사용자'와 '비밀번호 불일치' 에러를 동일하게 처리하여 
    // 공격자가 유효한 사용자 이메일을 열거(Username Enumeration)하지 못하도록 방어
    if (
      error.message === 'Invalid login credentials' || 
      error.status === 400
    ) {
      throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.');
    }
    
    throw new Error(error.message || '로그인 처리 중 오류가 발생했습니다.');
  }
};

/**
 * 5. 로그아웃 (Sign Out) 함수
 * - 세션을 안전하게 정리하고 로컬 스토리지 데이터 초기화 유도
 */
export const signOut = async (customClient?: SupabaseClient): Promise<void> => {
  const client = getClient(customClient);
  
  try {
    const { error } = await client.auth.signOut();
    if (error) {
      throw error;
    }
  } catch (error: any) {
    console.error('[Security Auth Log] Sign out failure:', error.message || error);
    throw new Error(error.message || '로그아웃 처리 중 오류가 발생했습니다.');
  }
};

/**
 * 6. 현재 활성화된 세션 정보 조회
 */
export const getSession = async (customClient?: SupabaseClient) => {
  const client = getClient(customClient);
  try {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  } catch (error) {
    console.error('[Security Auth Log] Failed to retrieve session:', error);
    return null;
  }
};
