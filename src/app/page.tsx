import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-white">
      <div className="text-center max-w-2xl px-4">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Bill<span className="text-brand-600">Flow</span>
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          청구서 생성부터 발송, 미수금 관리까지.
          <br />
          소규모 사업자를 위한 청구 자동화 서비스
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/signup"
            className="px-8 py-3 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700 transition-colors"
          >
            무료로 시작하기
          </Link>
          <Link
            href="/login"
            className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
          >
            로그인
          </Link>
        </div>
      </div>
    </div>
  );
}
