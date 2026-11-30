import { NextResponse } from "next/server";

// 폼을 받은 뒤 다른 화면으로 보내는 응답 (303). 갈 곳은 "/..." 처럼 사이트 안의 주소로만 적음(도메인 없이):
// 그러면 브라우저가 지금 보고 있는 사이트 주소에 이어 붙여서 감.
// 요청의 주소(request.url)로 전체 주소를 만들어 보내면 안 됨: 로컬(vercel dev)에서는 그 값이 브라우저가 보는 주소(3000번)가 아니라
// 안쪽에서 도는 서버의 주소(다른 포트)라서, 로그인에 성공해도 엉뚱한 주소로 가 버림
export const seeOther = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
