# BillFlow - Claude Code 유지보수 가이드

## 프로젝트 개요
소규모 사업자용 정기 청구/인보이스 자동화 SaaS 서비스

## 기술 스택
- **프레임워크**: Next.js 15 (App Router, TypeScript)
- **스타일링**: Tailwind CSS + @tailwindcss/forms
- **DB/인증**: Supabase (PostgreSQL + Auth + RLS)
- **이메일 발송**: Resend
- **주소 검색**: 다음 우편번호 서비스 (Daum Postcode)
- **사업자 조회**: 국세청 API (공공데이터포털)
- **유효성 검증**: Zod
- **아이콘**: Lucide React
- **배포**: Vercel (예정)

## 디렉토리 구조
```
src/
├── app/                    # Next.js App Router 페이지
│   ├── (auth)/            # 인증 페이지 (로그인, 회원가입)
│   ├── (dashboard)/       # 인증 필요 페이지
│   │   ├── dashboard/     # 대시보드 (통계 요약)
│   │   ├── clients/       # 고객 관리
│   │   ├── invoices/      # 청구서 목록
│   │   ├── invoices/[id]/ # 청구서 상세보기
│   │   └── settings/      # 사업자 정보 설정
│   └── api/               # API Route Handlers
│       ├── auth/callback/ # Supabase Auth 콜백
│       ├── clients/       # 고객 CRUD
│       ├── invoices/      # 청구서 CRUD
│       ├── invoices/send/ # 청구서 이메일 발송
│       └── business/      # 사업자등록번호 조회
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
- Supabase 타입: 제네릭 없이 사용 → 필요 시 `as` 캐스팅 (`as Record<string, unknown>`)

## DB 스키마 변경 시
1. `supabase/migrations/` 에 새 SQL 파일 추가
2. `src/types/database.ts` 타입 업데이트
3. RLS 정책 반드시 확인

## Supabase SQL 실행 주의
- SQL Editor에서 대량 SQL 실행 시 에러 발생 가능
- 테이블 생성, 인덱스, RLS, 함수/트리거를 **별도로 나눠서** 실행할 것
- 한글 주석(`--`)이 포함된 SQL은 인코딩 이슈 가능

## 외부 API 연동 현황
| 서비스 | 용도 | 환경변수 | 상태 |
|--------|------|----------|------|
| Resend | 청구서 이메일 발송 | `RESEND_API_KEY` | 연동 완료 |
| 다음 우편번호 | 주소 검색 | 없음 (Script 태그) | 연동 완료 |
| 국세청 API | 사업자번호 상태 조회 | `NTS_API_KEY` | 연동 완료 |
| 네이버 검색 API | 회사명 자동검색 | 미정 | 미연동 (예정) |
| 카카오 알림톡 | 청구서 알림 발송 | 미정 | 미연동 (예정) |

## 이메일 발송 참고
- Resend 무료: 하루 100통, `onboarding@resend.dev` 발신
- 무료 계정은 본인 이메일로만 수신 테스트 가능
- 커스텀 도메인 등록 시 누구에게나 발송 가능

## 환경변수
`.env.example` 파일 참고. 필수 변수:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase 프로젝트 URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase 공개 키
- `RESEND_API_KEY` - Resend 이메일 API 키
- `NTS_API_KEY` - 국세청 사업자 조회 API 키
- `KAKAO_REST_API_KEY` - 카카오 REST API 키 (로컬 검색용, 현재 미사용)
