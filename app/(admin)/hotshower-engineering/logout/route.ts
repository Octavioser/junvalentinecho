import { seeOther } from "@/common/redirect";

// 로그아웃: 이 브라우저의 세션 쿠키를 지우고 홈으로 보냄.
// (쿠키에 든 로그인 증서 자체는 만든 지 8시간이 지나야 효력이 끝남. 여기서는 이 브라우저에서 지우는 것까지)
export async function POST() {
    const res = seeOther("/");
    res.cookies.set(process.env.ADMIN_SESSION_COOKIE || 'admin_session', "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 0, // 삭제
    });
    return res;
}
