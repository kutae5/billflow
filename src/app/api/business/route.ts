import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { businessNumber } = await request.json();

  if (!businessNumber) {
    return NextResponse.json({ error: "사업자등록번호를 입력해주세요." }, { status: 400 });
  }

  // 하이픈 제거, 숫자만
  const cleaned = businessNumber.replace(/[^0-9]/g, "");

  if (cleaned.length !== 10) {
    return NextResponse.json({ error: "사업자등록번호는 10자리여야 합니다." }, { status: 400 });
  }

  const apiKey = process.env.NTS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API 키가 설정되지 않았습니다." }, { status: 500 });
  }

  try {
    // 국세청 사업자 상태조회 API
    const res = await fetch(
      `https://api.odcloud.kr/api/nts-businessman/v1/status?serviceKey=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ b_no: [cleaned] }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ error: "국세청 API 호출에 실패했습니다." }, { status: 502 });
    }

    const data = await res.json();

    if (!data.data || data.data.length === 0) {
      return NextResponse.json({ error: "조회 결과가 없습니다." }, { status: 404 });
    }

    const biz = data.data[0];

    return NextResponse.json({
      businessNumber: cleaned,
      taxType: biz.tax_type,           // 과세유형 (예: "부가가치세 일반과세자")
      status: biz.b_stt,               // 상태 (예: "계속사업자")
      statusCode: biz.b_stt_cd,        // 상태코드 ("01": 계속, "02": 휴업, "03": 폐업)
      companyName: biz.b_nm || "",     // 상호명 (제공되는 경우)
      endDate: biz.end_dt || "",       // 폐업일
    });
  } catch {
    return NextResponse.json({ error: "API 호출 중 오류가 발생했습니다." }, { status: 500 });
  }
}
