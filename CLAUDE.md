# BillFlow - Claude Code 유지보수 가이드

## 프로젝트 개요
소규모 사업자용 정기 청구/인보이스 자동화 SaaS 서비스

## 기술 스택
- **프레임워크**: Next.js 15 (App Router, TypeScript)
- **스타일링**: Tailwind CSS + @tailwindcss/forms
- **DB/인증**: Supabase (PostgreSQL + Auth + RLS)
- **유효성 검증**: Zod
- **아이콘**: Lucide React
- **배포**: Vercel (예정)

## 디렉토리 구조
```
src/
├── app/                    # Next.js App Router 페이지
│   ├── (auth)/            # 인증 페이지 (로그인, 회원가입)
│   ├── (dashboard)/       # 인증 필요 페이지 (대시보드, 고객, 청구서, 설정)
│   └── api/               # API Route Handlers
├── components/            # React 컴포넌트
│   ├── ui/               # 재사용 가능 UI 컴포넌트
│   ├── layout/           # 레이아웃 (사이드바, 헤더)
│   ├── clients/          # 고객 관련 컴포넌트
│   └── invoices/         # 청구서 관련 컴포넌트
├── lib/                   # 유틸리티 & 설정
│   ├── supabase/         # Supabase 클라이언트 (client/server/middleware)
│   └── validations/      # Zod 스키마
├── types/                 # TypeScript 타입 정의
└── hooks/                 # React Custom Hooks
supabase/
└── migrations/            # DB 마이그레이션 SQL
```

## 주요 명령어
```bash
npm run dev          # 개발 서버 (http://localhost:3000)
npm run build        # 프로덕션 빌드
npm run lint         # ESLint 검사
npm run type-check   # TypeScript 타입 검사
```

## 보안 규칙
- 모든 DB 테이블에 RLS (Row Level Security) 적용됨
- 서버 컴포넌트에서는 `@/lib/supabase/server` 사용
- 클라이언트 컴포넌트에서는 `@/lib/supabase/client` 사용
- API Route에서 반드시 `supabase.auth.getUser()`로 인증 확인
- 환경변수는 `.env.local`에 저장 (절대 커밋 금지)
- 입력값은 Zod 스키마로 검증 (`src/lib/validations/`)

## 코드 컨벤션
- 컴포넌트 파일: kebab-case (예: `client-form.tsx`)
- 타입 파일: kebab-case (예: `database.ts`)
- CSS: Tailwind 유틸리티 클래스 사용, cn() 헬퍼로 조건부 클래스
- 금액: 원(KRW) 단위, 정수 저장 (소수점 없음)
- 날짜: ISO 8601 형식 (`YYYY-MM-DD`)

## DB 스키마 변경 시
1. `supabase/migrations/` 에 새 SQL 파일 추가
2. `src/types/database.ts` 타입 업데이트
3. RLS 정책 반드시 확인

## 환경변수
`.env.example` 파일 참고. 필수 변수:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase 프로젝트 URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase 공개 키
