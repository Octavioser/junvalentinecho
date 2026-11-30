import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { authenticator } from "otplib";
import { SignJWT } from "jose";
import { head, put, BlobNotFoundError } from "@vercel/blob";
import { seeOther } from "@/common/redirect";

export const runtime = 'nodejs';

// 로그인: 이메일 + 6자리 코드를 확인하고 세션 쿠키를 심음 (쿠키 확인은 proxy.ts와 common/adminAuth.ts).
//
// 이 주소(/hotshower-engineering/login/submit)로 온 POST만 로그인으로 처리함.
// 예전에는 서버 액션이었는데, 서버 액션은 주소에 묶여 있지 않아서 사이트의 어느 주소로 보내도 실행됐음
// → 방화벽에서 로그인 주소에 걸어 둔 시도 횟수 제한이 다른 주소로 보낸 로그인 시도에는 걸리지 않았음.
// 지금은 로그인 시도가 반드시 이 주소를 거치므로, "/hotshower-engineering/login 으로 시작하는 주소" 규칙 하나로 전부 제한됨

// 로그인에 성공한 뒤 이 시간 동안은 다시 로그인할 수 없음: 코드 하나가 통하는 시간(30초) 동안 같은 코드를 두 번 쓰지 못하게
const REUSE_BLOCK_MS = 30_000;

// "마지막으로 로그인에 성공한 때"를 적어 두는 저장소 파일. 서버는 요청마다 새로 뜰 수 있어서 메모리에 적어 둘 수 없음.
// 파일 이름은 비밀키로 만든 값이라 밖에서 알 수 없음 (파일이 올라간 시각 = 마지막 로그인 시각이라 이름을 숨김)
const markerPath = () =>
    `admin-login/${createHmac("sha256", process.env.ADMIN_SESSION_SECRET!).update("last-login").digest("hex")}`;

// 방금(30초 안에) 로그인에 성공한 적이 있는지 확인하고, 없으면 지금 시각을 적어 둠.
// 저장소에 문제가 있을 때는 로그인을 막지 않음 (그때 관리자가 아예 못 들어가는 것보다 낫다고 봄)
const usedRecently = async (): Promise<boolean> => {
    try {
        const path = markerPath();
        const last = await head(path).catch((e) => {
            if (e instanceof BlobNotFoundError) return null; // 아직 한 번도 적은 적 없음
            throw e;
        });
        if (last && Date.now() - new Date(last.uploadedAt).getTime() < REUSE_BLOCK_MS) return true;
        await put(path, String(Date.now()), { access: "public", contentType: "text/plain", addRandomSuffix: false, allowOverwrite: true });
        return false;
    } catch (e) {
        console.error(e);
        return false;
    }
};

export async function POST(request: Request) {
    const here = new URL(request.url);
    // 실패하면 이유를 알려 주지 않고 홈으로 보냄 (예전과 같음)
    const fail = () => seeOther("/");

    // 다른 사이트의 화면에서 보낸 요청은 받지 않음 (브라우저는 폼을 보낼 때 어느 사이트에서 보냈는지 Origin에 적음)
    const origin = request.headers.get("origin");
    if (origin) {
        const hosts = [here.host, request.headers.get("host"), request.headers.get("x-forwarded-host")];
        let originHost: string | null = null;
        try { originHost = new URL(origin).host; } catch { /* 올바른 주소가 아니면 아래에서 거절 */ }
        if (!originHost || !hosts.includes(originHost)) return new NextResponse(null, { status: 403 });
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) return fail();

    const id = String(formData.get("eg") ?? "");
    const code = String(formData.get("code") ?? "");
    const ok = authenticator.verify({
        token: code,
        secret: process.env.ADMIN_TOTP_SECRET!, // Base32
    });
    if (!ok || id !== process.env.ADMIN_TOTP_EMAIL) return fail();
    // 맞는 코드라도 방금 한 번 쓴 것이면 받지 않음
    if (await usedRecently()) return fail();

    // ▶ JWT 만들기 (8시간 유효)
    const jwt = await new SignJWT({ sub: "admin-1", role: "admin", v: 1 })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("8h")
        .sign(new TextEncoder().encode(process.env.ADMIN_SESSION_SECRET!));

    // ▶ 쿠키에 저장 (HttpOnly/Strict)하고 관리자 화면으로
    const res = seeOther("/hotshower-engineering");
    res.cookies.set(process.env.ADMIN_SESSION_COOKIE || 'admin_session', jwt, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 60 * 60 * 8,
    });
    return res;
}
