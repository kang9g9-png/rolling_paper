# 디지털 롤링페이퍼 서비스 개발 & 테스트 결과 문서 (Walkthrough)

Supabase 기반의 백엔드 구축을 위해 제안된 **디지털 롤링페이퍼 데이터베이스 설계**를 수립하고, RLS(행 수준 보안)가 켜진 상태에서도 정상 작동하는지 직관적으로 검증할 수 있는 **테스트용 미니 웹 애플리케이션** 개발을 완료했습니다.

---

## 1. 생성된 소스코드 및 파일
- **[database_design.md](file:///c:/Users/813-34/Documents/kng/rollingpaper/database_design.md)**: ERD 다이어그램, boards 및 messages 상세 스펙, RLS 보안 정책 및 실행 DDL 쿼리 스크립트.
- **[index.html](file:///c:/Users/813-34/Documents/kng/rollingpaper/index.html)**: Supabase SDK CDN 탑재, 연동 설정 폼, 회원가입/로그인(Auth) 폼, 보드 생성 폼, 실시간 로그 모니터 및 등록된 보드 그리드.
- **[style.css](file:///c:/Users/813-34/Documents/kng/rollingpaper/style.css)**: 네온 다크 모드, 투명한 글래스모피즘(Glassmorphism) 기반 디자인 스타일시트.
- **[app.js](file:///c:/Users/813-34/Documents/kng/rollingpaper/app.js)**: Supabase Auth 세션 기반의 creator_id 매핑, RLS 준수 인서트 및 목록 동기화 처리 자바스크립트 로직.

---

## 2. RLS가 활성화(Enable)되었을 때의 검증 메커니즘

Supabase에 테이블을 생성하고 **RLS를 활성화한 상태**에서도 애플리케이션이 충돌 없이 작동하도록 아래의 두 가지 핵심 흐름을 구현했습니다.

### 시나리오 A: 익명(비로그인) 상태로 보드 생성하기
1. 사용자가 테스트 앱에 Supabase URL과 Anon Key만 입력하여 연동합니다.
2. 회원가입/로그인을 하지 않은 상태에서 보드 제목과 내용을 작성하고 **'보드 데이터 인서트 실행'**을 클릭합니다.
3. `app.js`에서 세션 정보가 없으므로 `creator_id`를 `null`로 보냅니다.
4. Supabase의 RLS 정책인 `(auth.uid() is null and creator_id is null)`을 충족하여 정상적으로 인서트가 성공합니다.

### 시나리오 B: 회원 로그인 상태로 보드 생성하기
1. 테스트 앱의 **사용자 인증 (Auth) 카드**를 통해 이메일과 비밀번호로 회원가입 및 로그인을 진행합니다.
2. 로그인이 완료되면 `app.js`에서 Supabase가 발급한 JWT 세션을 갱신하여 **'방장 ID (Creator UUID)'** 입력칸에 본인의 고유 ID를 자동으로 연동합니다.
3. 보드를 생성하면 데이터베이스의 `creator_id` 컬럼에 자신의 User ID가 매핑되어 저장됩니다.
4. Supabase의 RLS 정책인 `(auth.uid() is not null and creator_id = auth.uid())`을 통과하여 안전하게 인서트가 성공하며, 이후 본인이 생성한 보드만 수정/삭제할 수 있는 권한을 얻게 됩니다.
