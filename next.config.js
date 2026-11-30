/** @type {import('next').NextConfig} */
const nextConfig = {
    // 개발 서버(로컬)에만 쓰이는 설정: 같은 공유기에 물린 휴대폰 등에서 http://192.168.x.x:3000 으로 접속해 볼 수 있게 허용.
    // 없으면 Next가 그 기기의 개발용 연결(/_next/hmr)을 막는데, 그때 vercel dev가 오류를 내며 꺼짐. 실제 사이트에는 영향 없음
    allowedDevOrigins: ['192.168.*.*'],
    // 응답에 "X-Powered-By: Next.js"를 붙이지 않음 (무엇으로 만든 사이트인지 굳이 알리지 않음)
    poweredByHeader: false,
    // 모든 응답에 붙이는 보안 헤더
    async headers() {
        return [{
            source: '/:path*',
            headers: [
                // 파일 형식을 브라우저가 내용으로 짐작해서 바꿔 해석하지 않게
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                // 다른 사이트가 이 사이트를 자기 화면 안(iframe)에 넣지 못하게 (버튼을 속여 누르게 하는 수법 방지)
                { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                // 다른 사이트로 나갈 때는 이 사이트의 주소 전체가 아니라 도메인까지만 알림 (Vimeo 영상은 도메인만 확인하므로 그대로 나옴)
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                // 화면 넣기 금지(위와 같은 뜻의 새 표준), 플러그인 금지, 주소 기준 바꿔치기 금지, 폼은 이 사이트로만 보냄.
                // 스크립트·그림 출처를 제한하는 규칙은 넣지 않음 (Next가 쓰는 스크립트, 저장소 그림·음악, Vimeo가 걸리지 않게 하려면 따로 손봐야 함)
                { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
            ],
        }];
    },
    experimental: {
        proxyClientMaxBodySize: '50mb'
    },
    images: {
        // 쓸 수 있는 압축 품질: 75(기본), 90(작품 표시용, app/common/image.ts의 ARTWORK_QUALITY)
        qualities: [75, 90],
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'uwkvvru2scgcmnbh.public.blob.vercel-storage.com',
                port: '',
            },
        ],
    },
};

module.exports = nextConfig;