import type { MetadataRoute } from "next";
import { SITE_URL } from "@/common/site";

// /robots.txt: 검색 엔진에게 "어디를 읽어도 되는지"와 "사이트맵이 어디 있는지"를 알려 주는 파일.
// 관리자 화면과 내부 주소(api)는 읽지 말라고 적음 (어차피 로그인 없이는 못 보지만, 검색 결과에 주소가 뜨지 않게)
export default function robots(): MetadataRoute.Robots {
    return {
        rules: [{ userAgent: "*", allow: "/", disallow: ["/hotshower-engineering", "/api/"] }],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
