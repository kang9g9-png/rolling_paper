# 디지털 롤링페이퍼 서비스 데이터베이스 설계서 (Supabase 기반)

이 문서는 Supabase를 활용하여 서버리스 백엔드를 구축하기 위한 **디지털 롤링페이퍼(Digital Rolling Paper)** 서비스의 데이터베이스 스키마 및 보안 정책 설계서입니다.

---

## 1. 테이블 관계 다이어그램 (ERD)

```mermaid
erDiagram
    users {
        uuid id PK "Supabase Auth User ID"
        string email
    }
    boards {
        uuid id PK "기본키 (UUID)"
        string title "보드 제목"
        string description "보드 설명 (선택)"
        string background_color "배경색 (Hex 또는 CSS)"
        string theme "테마 스타일"
        string access_code "비공개 방 비밀번호 (선택)"
        uuid creator_id FK "생성자 ID (users.id, 선택)"
        timestamp created_at "생성일시"
        timestamp updated_at "수정일시"
    }
    messages {
        uuid id PK "기본키 (UUID)"
        uuid board_id FK "보드 ID (boards.id)"
        string sender "작성자명 (익명 가능)"
        text content "메시지 내용"
        string text_color "텍스트 색상"
        string bg_color "포스트잇 배경색"
        float x_position "포스트잇 X 좌표 (드래그 배치용, 선택)"
        float y_position "포스트잇 Y 좌표 (드래그 배치용, 선택)"
        integer z_index "레이어 순서 (선택)"
        string emoji "선택한 스티커/이모지 (선택)"
        uuid writer_id FK "작성자 ID (회원 작성시 users.id, 선택)"
        timestamp created_at "생성일시"
    }

    users ||--o{ boards : "creates"
    boards ||--o{ messages : "contains"
    users ||--o{ messages : "writes"
```

---

## 2. 테이블 상세 설계

### ① `boards` 테이블 (롤링페이퍼 방)
사용자가 롤링페이퍼를 생성할 때 저장되는 테이블입니다.

| 컬럼명 | 데이터 타입 | 제약 조건 | 기본값 | 설명 |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY` | `gen_random_uuid()` | 보드의 고유 식별자 (UUID) |
| `title` | `varchar(100)` | `NOT NULL` | - | 롤링페이퍼 방 제목 |
| `description` | `text` | `NULL` | - | 방에 대한 설명 또는 공지사항 |
| `background_color`| `varchar(20)` | `NOT NULL` | `'#ffffff'` | 보드 배경색 (단색/그라디언트) |
| `theme` | `varchar(30)` | `NOT NULL` | `'default'` | 보드 테마 템플릿 정보 |
| `access_code` | `varchar(20)` | `NULL` | - | 방 입장/조회 시 필요한 비밀번호 (선택) |
| `creator_id` | `uuid` | `FOREIGN KEY` | `auth.uid()` | 보드 개설자 ID (`auth.users.id` 참조, 비로그인 시 NULL 가능) |
| `created_at` | `timestamptz` | `NOT NULL` | `now()` | 생성 일시 (타임존 포함) |
| `updated_at` | `timestamptz` | `NOT NULL` | `now()` | 최종 수정 일시 (타임존 포함) |

> [!NOTE]
> `creator_id`는 Supabase Auth의 `auth.users` 테이블을 참조합니다. 비로그인 사용자(익명)도 방을 만들 수 있게 하려면 `NULL` 허용으로 설정합니다.

---

### ② `messages` 테이블 (포스트잇 메시지)
방문자들이 특정 보드에 남기는 포스트잇 메시지 데이터입니다.

| 컬럼명 | 데이터 타입 | 제약 조건 | 기본값 | 설명 |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY` | `gen_random_uuid()` | 메시지 고유 식별자 (UUID) |
| `board_id` | `uuid` | `FOREIGN KEY` | - | 소속된 보드 ID (`boards.id` 참조, `ON DELETE CASCADE`) |
| `sender` | `varchar(50)` | `NOT NULL` | `'익명'` | 작성자 닉네임 |
| `content` | `text` | `NOT NULL` | - | 포스트잇 내용 |
| `text_color` | `varchar(20)` | `NOT NULL` | `'#000000'` | 글자 색상 |
| `bg_color` | `varchar(20)` | `NOT NULL` | `'#fff7c2'` | 포스트잇 배경색 (기본 포스트잇 노란색) |
| `x_position` | `numeric(5,2)`| `NULL` | `0.00` | 화면 상의 X 위치 비율 (0% ~ 100%) |
| `y_position` | `numeric(5,2)`| `NULL` | `0.00` | 화면 상의 Y 위치 비율 (0% ~ 100%) |
| `z_index` | `integer` | `NOT NULL` | `1` | 포스트잇이 겹칠 때의 적층 순서 |
| `emoji` | `varchar(10)` | `NULL` | - | 부착된 반응 스티커 (선택) |
| `writer_id` | `uuid` | `FOREIGN KEY` | `auth.uid()` | 작성자 계정 ID (로그인 작성 시 `auth.users.id` 참조, 익명인 경우 NULL) |
| `created_at` | `timestamptz` | `NOT NULL` | `now()` | 작성 일시 |

> [!IMPORTANT]
> **관계성 (`Foreign Key`)**: `board_id`는 `boards` 테이블의 `id`를 참조하며, 보드가 삭제될 경우 그에 딸린 모든 메시지도 자동으로 삭제되도록 `ON DELETE CASCADE` 옵션을 설정해야 데이터 무결성이 유지됩니다.

---

## 3. Supabase 최적화 및 보안 설계 (RLS)

Supabase는 클라이언트가 데이터베이스에 직접 쿼리하므로, **행 수준 보안 (Row Level Security, RLS)** 설정이 필수적입니다.

### Row Level Security (RLS) 정책 제안

#### A. `boards` 테이블 정책
1. **조회 (SELECT)**: 누구나 조회 가능 (익명 포함). 단, `access_code`가 존재할 경우 클라이언트단 혹은 RLS 레벨에서 검증 처리.
2. **생성 (INSERT)**: 로그인한 사용자 또는 익명 사용자 누구나 가능. (기획에 따라 회원만 생성 가능하게 제한할 수도 있음)
3. **수정/삭제 (UPDATE/DELETE)**: 보드 생성자(`creator_id = auth.uid()`)만 가능.

#### B. `messages` 테이블 정책
1. **조회 (SELECT)**: 해당 보드를 볼 수 있는 사람은 모든 메시지 조회 가능.
2. **생성 (INSERT)**: 누구나 작성 가능 (익명 방명록 특성).
3. **수정/삭제 (UPDATE/DELETE)**: 메시지 작성자 본인(`writer_id = auth.uid()`) 또는 해당 **보드의 소유자(보드 개설자)**만 수정/삭제 권한 부여.

---

## 4. 테이블 생성 SQL DDL 스크립트

Supabase 대시보드의 **SQL Editor**에 그대로 복사해서 실행할 수 있는 SQL 코드입니다.

```sql
-- 1. UUID 확장 모듈 활성화 (기본 설정되어 있으나 확인용)
create extension if not exists "uuid-ossp";

-- 2. boards 테이블 생성
create table public.boards (
    id uuid default gen_random_uuid() primary key,
    title varchar(100) not null,
    description text,
    background_color varchar(20) default '#ffffff' not null,
    theme varchar(30) default 'default' not null,
    access_code varchar(20),
    slug varchar(100) unique,
    creator_id uuid references auth.users(id) on delete set null,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 3. messages 테이블 생성
create table public.messages (
    id uuid default gen_random_uuid() primary key,
    board_id uuid references public.boards(id) on delete cascade not null,
    sender varchar(50) default '익명' not null,
    content text not null,
    text_color varchar(20) default '#000000' not null,
    bg_color varchar(20) default '#fff7c2' not null,
    x_position numeric(5,2) default 0.00,
    y_position numeric(5,2) default 0.00,
    z_index integer default 1 not null,
    emoji varchar(10),
    writer_id uuid references auth.users(id) on delete set null,
    created_at timestamptz default now() not null
);

-- 4. 성능 최적화를 위한 인덱스 설정
create index idx_messages_board_id on public.messages(board_id);
create index idx_boards_creator_id on public.boards(creator_id);

-- 5. 실시간 동기화(Realtime) 활성화
alter publication supabase_realtime add table public.messages;

-- 6. RLS 활성화
alter table public.boards enable row level security;
alter table public.messages enable row level security;

-- 7. boards RLS Policy 정의
create policy "보드는 누구나 조회할 수 있습니다." 
on public.boards for select 
using (true);

create policy "로그인한 사용자는 본인의 creator_id로 보드를 생성할 수 있습니다." 
on public.boards for insert 
to authenticated
with check (
    auth.uid() = creator_id
);

create policy "보드 생성자만 수정하거나 삭제할 수 있습니다." 
on public.boards for all 
using (auth.uid() = creator_id);

-- 8. messages RLS Policy 정의
create policy "메시지는 누구나 조회할 수 있습니다." 
on public.messages for select 
using (true);

create policy "메시지는 누구나 생성할 수 있습니다." 
on public.messages for insert 
with check (
    -- 로그인 사용자는 본인의 writer_id로만 생성 가능
    (auth.uid() is not null and writer_id = auth.uid())
    or
    -- 비로그인 사용자는 writer_id를 null로만 생성 가능 (인증 충돌 방지)
    (auth.uid() is null and writer_id is null)
);

create policy "메시지 작성자 또는 보드 생성자만 수정/삭제할 수 있습니다." 
on public.messages for all 
using (
    auth.uid() = writer_id 
    or 
    exists (
        select 1 from public.boards 
        where boards.id = messages.board_id 
        and boards.creator_id = auth.uid()
    )
);
```

---

## 5. 애플리케이션 시나리오별 SQL DML 쿼리

실제 서비스 개발 및 운영 시 API 또는 백엔드 로직에서 사용되는 SQL 쿼리 모음입니다.

### ① 보드(방) 관련 쿼리

#### A. 새로운 보드 생성 (Insert)
*사용자가 새로운 롤링페이퍼 방을 개설할 때 실행됩니다.*
```sql
insert into public.boards (
    title, 
    description, 
    background_color, 
    theme, 
    access_code, 
    creator_id
) values (
    '민수의 30번째 생일 축하해!', 
    '민수에게 따뜻한 한마디씩 남겨주세요.', 
    '#FFE4E1', -- 분홍색 계열
    'birthday_party', 
    '1234', -- 방 비밀번호 (해시하여 저장하는 것을 권장)
    'd8b746a5-cfb2-4d22-8d76-bc3d89bf2402' -- 생성자 UUID (익명인 경우 null 가능)
) returning id, title, created_at;
```

#### B. 최근 생성된 보드 목록 조회 (Select with Pagination)
*보드 찾기 또는 대시보드 화면에 사용됩니다.*
```sql
select 
    id, 
    title, 
    description, 
    created_at
from public.boards
order by created_at desc
limit 10 offset 0; -- 1페이지 (10개씩 페이징)
```

#### C. 보드 메타데이터 수정 (Update)
*방 개설자가 방의 제목이나 디자인 테마를 편집할 때 사용됩니다.*
```sql
update public.boards
set 
    title = '민수의 30번째 생일파티 롤링페이퍼',
    background_color = '#FFD700', -- 황금색으로 변경
    theme = 'golden_star',
    updated_at = now()
where id = 'a8c12b34-8f92-4d7a-8f55-7cf2a9db48cd'
  and creator_id = 'd8b746a5-cfb2-4d22-8d76-bc3d89bf2402'; -- 방장 권한 확인
```

---

### ② 메시지(포스트잇) 관련 쿼리

#### A. 특정 보드의 포스트잇 전체 조회 (Select)
*사용자가 롤링페이퍼 방에 입장했을 때, 해당 방의 모든 메시지를 가져옵니다. 겹침 순서(`z_index`) 및 생성일 순으로 정렬합니다.*
```sql
select 
    id,
    sender,
    content,
    text_color,
    bg_color,
    x_position,
    y_position,
    z_index,
    emoji,
    created_at
from public.messages
where board_id = 'a8c12b34-8f92-4d7a-8f55-7cf2a9db48cd'
order by z_index asc, created_at asc;
```

#### B. 메시지(포스트잇) 작성 (Insert)
*방문자가 방명록 메시지를 등록합니다. 익명 작성과 회원 작성을 분기 처리할 수 있습니다.*
```sql
insert into public.messages (
    board_id, 
    sender, 
    content, 
    text_color, 
    bg_color, 
    x_position, 
    y_position,
    z_index,
    writer_id
) values (
    'a8c12b34-8f92-4d7a-8f55-7cf2a9db48cd', -- 대상 보드 UUID
    '은지', 
    '민수야 생일 축하해! 앞으로도 쭉 좋은 친구로 지내자~', 
    '#333333', 
    '#FFF9A6', -- 포스트잇 노란색
    15.50, -- 가로 좌표비율
    42.10, -- 세로 좌표비율
    1, -- 초기 레이어 순서
    null -- 비회원/익명 작성 시 null
) returning id, sender, created_at;
```

#### C. 포스트잇 드래그 위치 이동 및 레이어 순서 변경 (Update)
*화면에서 포스트잇을 끌어서 배치 위치를 바꿨을 때의 동기화 쿼리입니다.*
```sql
update public.messages
set 
    x_position = 25.80,
    y_position = 50.30,
    z_index = 12 -- 최상단으로 올림
where id = 'e4a21d56-bc94-4f81-9d2a-fa139dfb931b'
  and (writer_id = 'd8b746a5-cfb2-4d22-8d76-bc3d89bf2402' or exists (
      select 1 from public.boards 
      where boards.id = messages.board_id and boards.creator_id = 'd8b746a5-cfb2-4d22-8d76-bc3d89bf2402'
  )); -- 본인이 쓴 메시지이거나, 보드 개설자인 경우에만 위치 이동 허용
```

#### D. 메시지 삭제 (Delete)
*부적절한 내용의 포스트잇을 작성자 본인 혹은 보드 주인이 삭제할 때 수행됩니다.*
```sql
delete from public.messages
where id = 'e4a21d56-bc94-4f81-9d2a-fa139dfb931b';
```

---

### ③ 집계 및 어드민용 통계 쿼리

#### A. 내가 만든 보드 목록 및 각 보드별 메시지 개수 조회 (JOIN & Group By)
*사용자의 마이페이지 등에서 보드 목록과 함께 포스트잇 개수를 표시할 때 요긴합니다.*
```sql
select 
    b.id as board_id,
    b.title,
    b.created_at,
    count(m.id) as message_count
from public.boards b
left join public.messages m on b.id = m.board_id
where b.creator_id = 'd8b746a5-cfb2-4d22-8d76-bc3d89bf2402' -- 특정 사용자
group by b.id
order by b.created_at desc;
```

#### B. 가장 메시지가 많이 작성된 핫한 보드 TOP 5 (Aggregation)
*인기 있는 롤링페이퍼 방을 추천 리스트로 띄울 때 사용됩니다.*
```sql
select 
    b.id,
    b.title,
    count(m.id) as total_messages
from public.boards b
inner join public.messages m on b.id = m.board_id
group by b.id
order by total_messages desc
limit 5;
```
