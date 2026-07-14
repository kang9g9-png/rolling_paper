# 디지털 롤링페이퍼 서비스 기능 및 데이터 명세서 (고도화 버전)

본 문서는 디지털 롤링페이퍼 서비스의 **사용자 인증**, **보드(Canvas)** 및 **포스트잇 상호작용**의 UI/UX 상세 스펙과 데이터 흐름(호흡)을 정의한 표준 개발 명세서입니다.

---

## 1. 사용자 인증 (User Authentication) 명세

사용자 인증은 Supabase Auth 서비스를 기반으로 하며, 이메일 회원가입 및 로그인을 통해 개인화된 보드 개설 및 수정 권한 관리를 처리합니다.

### 1.1 UI/UX 인증 규칙
- **회원가입 (Sign Up)**:
  - 입력 필드: 이메일(Email) 주소, 비밀번호(Password)
  - 검증 규칙: 이메일 정규식 포맷 확인, 비밀번호는 보안 안전성을 위해 **최소 6자 이상** 필수 제약.
- **로그인 및 세션 상태 관리 (Sign In & Session)**:
  - 로그인 성공 시 Supabase SDK가 발급한 액세스 토큰(JWT)을 브라우저 로컬 스토리지에 보존하여 자동 로그인 처리.
  - 로그인 완료 시 사용자 메인 뷰로 즉시 전환되며, 자신이 개설한 보드 목록 및 작성한 포스트잇 리스트를 마이페이지에서 통합 관리 가능.
- **로그아웃 (Sign Out)**:
  - 로그아웃 클릭 시 브라우저 내 세션 메모리를 안전하게 삭제하고, 비로그인(익명) 권한 상태로 복귀.

### 1.2 권한 매트릭스 (Permission Matrix)
로그인 세션 존재 여부에 따라 테이블(RLS Policy)의 권한이 다음과 같이 통제됩니다.

| 대상 기능 | 익명 사용자 (Anonymous) | 로그인 회원 (Authenticated) | 보드 개설 방장 (Board Owner) |
| :--- | :--- | :--- | :--- |
| **보드 조회 (SELECT)** | 허용 (접근 코드 일치 시) | 허용 | 허용 |
| **보드 생성 (INSERT)** | 허용 (단, `creator_id`는 NULL) | 허용 (`creator_id`에 본인 ID 저장) | - |
| **보드 테마 수정 (UPDATE)**| 불가 | 불가 | **허용** (자신의 보드만 가능) |
| **포스트잇 부착 (INSERT)** | 허용 (단, `writer_id`는 NULL) | 허용 (`writer_id`에 본인 ID 저장) | 허용 |
| **포스트잇 이동 (UPDATE)** | 불가 (본인이 쓴 글만 로컬 편집) | **허용** (자신의 포스트잇만 가능) | **허용** (내 보드 위의 포스트잇만 가능) |
| **포스트잇 삭제 (DELETE)** | 불가 | **허용** (자신의 포스트잇만 가능) | **허용** (내 보드 위의 포스트잇만 가능) |

---

## 2. 보드 (Board) 기능 명세

보드는 사용자들이 남긴 포스트잇 메시지 카드가 시각적으로 렌더링되고 동적으로 정렬되는 디지털 캔버스 영역입니다.

### 2.1 UI 스펙
* **배경 영역 (Canvas Background)**: 
  - 보드 배경은 고정된 단색, linear/radial 그라디언트, 혹은 지정된 테마 이미지 템플릿으로 제공됩니다.
  - 모바일 해상도에 맞춰 유연하게 리사이징되는 반응형 레이아웃을 사용하며, 가로세로 비율(AspectRatio)은 4:3 혹은 16:9의 가상 비율을 유지합니다.
* **로딩 인디케이터 (Skeleton UI)**:
  - 보드 데이터 수신 전, 실제 포스트잇 크기와 유사한 은은한 펄스 효과 애니메이션(`@keyframes pulse`)을 가진 스켈레톤 카드를 배치해 인지적 대기 시간을 줄입니다.
* **실시간 동시 접속자 수**:
  - Supabase Presence를 이용해 현재 이 보드를 함께 조회하고 있는 실시간 접속자 수를 우측 상단에 라이트 그린(`#34D399`) 네온 펄스 뱃지와 함께 표시합니다.

### 2.2 UX/UI 상호작용
* **줌 앤 팬 (Zoom & Pan)**:
  - 데스크톱: 마우스 휠 스크롤을 통해 보드 화면을 확대/축소(`Transform: scale()`)할 수 있으며, 마우스 우클릭 드래그로 화면을 횡이동(Pan)할 수 있습니다.
  - 모바일: 두 손가락 핀치 줌(Pinch-to-zoom) 및 스와이프를 지원합니다.
* **카드 자동 정렬/자유 배치 전환**:
  - 격자형 정렬(Grid View)과 자유 드래그 배치(Free Transform View) 간의 스위치 버튼을 좌측 하단에 제공하여, 정돈된 뷰와 아날로그 롤링페이퍼 고유의 무작위 배치 재미를 둘 다 만족시킵니다.

---

## 3. 포스트잇 (Post-it) 기능 명세

방문자가 남기는 개별 포스트잇 메시지에 대한 제어 플로우 및 인터랙션 정의입니다.

### 3.1 UI/UX 핵심 규칙 (UI/UX Rules)
- **5가지 파스텔 색상 팔레트 스펙**:
  - **Yellow**: 배경 `#FEF08A` | 글자 `#854D0E` (어두운 황토색)
  - **Green**: 배경 `#BBF7D0` | 글자 `#166534` (짙은 초록색)
  - **Blue**: 배경 `#BAE6FD` | 글자 `#075985` (네이비 블루)
  - **Pink**: 배경 `#FBCFE8` | 글자 `#9D174D` (자주색)
  - **Purple**: 배경 `#E9D5FF` | 글자 `#6B21A8` (짙은 보라색)
- **입력 제약 사항 (Character Limits)**:
  - **닉네임 (`nickname`)**: **최대 15자** 제한.
  - **메시지 내용 (`content`)**: **최대 120자** 제한.
- **드래그 허용 범위 (Boundary Safety Bounds)**:
  - 카드가 화면 바깥으로 완전히 유실되지 않도록 가로/세로 좌표 비율은 전체 캔버스 영역 대비 **`0%`에서 `88%` 사이**로 이동 범위를 강제 제한합니다.

### 3.2 드래그 및 레이어 정렬 (Drag & Layer Physics)
- **드래그 물리 피드백**: 드래그하는 속도 및 텐션에 비례해 미세하게 카드가 틸팅 회전(`rotate`)하는 애니메이션을 적용해 사실적인 손맛을 구현합니다.
- **선택 시 맨 앞으로 (Bring to Front)**: 클릭 및 드래그 시작 시 해당 카드의 `z-index`를 캔버스 내 최상위값(`max z-index + 1`)으로 동적 갱신하여 겹침 시 시각적 혼선을 해결합니다.

---

## 4. 데이터 흐름 (Data Breath) 시퀀스

### 4.1 회원가입 및 로그인 데이터 호흡

```mermaid
sequenceDiagram
    participant User as 사용자 브라우저
    participant Auth as Supabase Auth Server
    participant DB as 데이터베이스 세션

    User->>User: 1. 가입/로그인 폼 입력 (이메일, 패스워드 > 6자)
    User->>Auth: 2. signInWithPassword() 또는 signUp() 요청
    Note over Auth: 사용자 정보 매칭 및 비밀번호 단방향 암호화 검증
    Auth-->>User: 3. JWT 세션 토큰 반환 (Access & Refresh Token)
    User->>User: 4. 로컬 스토리지에 세션 저장 및 AuthState 갱신
    User->>DB: 5. 세션 기반 RLS 정책 자동 활성화 (auth.uid() 매핑)
```

---

### 4.2 작성 (Create) 시나리오 데이터 호흡

```mermaid
sequenceDiagram
    participant User as 작성자 클라이언트
    participant DB as Supabase Database
    participant Channel as Realtime Channel
    participant Others as 타 접속자 클라이언트

    User->>User: 1. 입력 폼 검증 (닉네임 < 15자, 내용 < 120자)
    User->>User: 2. 캔버스 중앙 영역(20% ~ 60%) 내 랜덤 좌표(x, y) 연산
    User->>User: 3. 임의의 틸트 각도(rotation: -6deg ~ +6deg) 생성
    User->>DB: 4. INSERT (content, nickname, x, y, color, rotation, writer_id)
    Note over DB: 로그인 회원은 writer_id=auth.uid() / 비회원은 writer_id=NULL 로직 저장
    DB-->>User: 5. 완료 응답 및 반환값 수신
    DB-->>Channel: 6. 'INSERT' 브로드캐스트 이벤트 발행
    Channel-->>Others: 7. 실시간 삽입 수신 및 Framer Motion 스케일업 렌더링
```

---

### 4.3 이동 (Update) 시나리오 데이터 호흡

```mermaid
sequenceDiagram
    participant ActiveUser as 드래그 중인 유저
    participant DB as Supabase Database
    participant Channel as Realtime Channel
    participant OtherUsers as 다른 접속자들

    ActiveUser->>ActiveUser: 1. Drag 시작 (onDragStart) -> 'activeDragId' 세팅
    Note over ActiveUser: [동기화 락킹] 타인이 이 카드를 동시에 움직여도 드래그가 끊기지 않게 수신 잠금
    ActiveUser->>ActiveUser: 2. 마우스 이동 (mousemove) -> GPU 가속 기반 렌더링 (transform: translate3d)
    ActiveUser->>ActiveUser: 3. Drag 종료 (onDragEnd) -> 'activeDragId' 해제
    ActiveUser->>ActiveUser: 4. BoundingClientRect 계산 -> 절대 px 좌표를 상대 백분율(x%, y%)로 변환
    ActiveUser->>DB: 5. UPDATE (x = relativeX, y = relativeY) WHERE id = cardId
    Note over DB: RLS 정책 검사 (본인 작성 카드이거나, 보드 소유 방장일 때만 UPDATE 적용)
    DB-->>Channel: 6. 'UPDATE' 브로드캐스트 이벤트 발행
    Channel-->>OtherUsers: 7. 실시간 좌표 수신 -> Framer Motion Spring 애니메이션으로 스무스하게 위치 이동
```

---

## 5. 프론트엔드 테스트용 가짜 데이터 (Mock Data) 규격

```json
[
  {
    "id": "e4a21d56-bc94-4f81-9d2a-fa139dfb931b",
    "nickname": "코딩하는 길동이",
    "content": "민수야 생일 진심으로 축하한다! 내년엔 우리 꼭 더 멋진 웹앱 출시하자. 파이팅!",
    "x": 12.50,
    "y": 15.20,
    "color": "#FEF08A",
    "rotation": -4
  },
  {
    "id": "bfd927a4-9dfb-4cc1-8e7c-b17b6dc9a24d",
    "nickname": "디자이너 수진",
    "content": "오늘 생일 파티 분위기 너무 좋다~ 🎂 케익 진짜 맛있었어! 맛난 거 많이 먹고 행복한 하루 보내!",
    "x": 48.20,
    "y": 22.80,
    "color": "#FBCFE8",
    "rotation": 3
  },
  {
    "id": "902c31e2-cf22-4fb2-a8c6-dc92ba7f10b2",
    "nickname": "기획자 영희",
    "content": "기획서 검토하고 포스트잇 붙여봐요! 드래그 인터랙션이 너무 쫀득해서 계속 만지게 되네 ㅎㅎ 대박 예감!",
    "x": 72.10,
    "y": 55.40,
    "color": "#BBF7D0",
    "rotation": -2
  },
  {
    "id": "89b7cf92-12af-402f-b489-7cfdb2a9a83d",
    "nickname": "러닝메이트 지섭",
    "content": "건강하게 오래오래 개발하자! 매일 밤샘하는 거 몸 상하니까 조절하고, 주말에 같이 러닝 가자.",
    "x": 25.40,
    "y": 62.10,
    "color": "#BAE6FD",
    "rotation": 5
  },
  {
    "id": "a92d4f23-8cfb-4bd2-9b21-827fbca981cf",
    "nickname": "글로벌 롤러",
    "content": "Happy Birthday Minsu! Hope you have a wonderful day filled with joy and laughter. Cheers! 🎉",
    "x": 60.80,
    "y": 10.50,
    "color": "#E9D5FF",
    "rotation": -5
  }
]
```
