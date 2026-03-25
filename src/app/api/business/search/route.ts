import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API 키가 설정되지 않았습니다." }, { status: 500 });
  }

  try {
    const res = await fetch(
      `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=10`,
      {
        headers: { Authorization: `KakaoAK ${apiKey}` },
      }
    );

    if (!res.ok) {
      return NextResponse.json({ error: "카카오 API 호출 실패" }, { status: 502 });
    }

    const data = await res.json();

    const results = data.documents.map((doc: {
      place_name: string;
      road_address_name: string;
      address_name: string;
      phone: string;
      category_name: string;
    }) => ({
      name: doc.place_name,
      address: doc.road_address_name || doc.address_name,
      phone: doc.phone,
      category: doc.category_name,
    }));

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "검색 중 오류가 발생했습니다." }, { status: 500 });
  }
}
