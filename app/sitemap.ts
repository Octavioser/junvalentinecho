import type { MetadataRoute } from "next";
import { getArtworks } from "@/common/comon";
import { seasonCovers } from "@/common/season";
import { SITE_URL } from "@/common/site";

// /sitemap.xml: 검색 엔진에게 이 사이트에 어떤 화면들이 있는지 알려 주는 목록.
// 고정 화면(홈, 2D, 3D, VIDEO, cv/bio) + 2D 화면에 나오는 시즌마다 한 줄. 시즌은 관리자가 바꾸면 여기에도 바로 반영됨
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const seasons = seasonCovers(await getArtworks()).map(({ season }) => season);
    return [
        { url: `${SITE_URL}/`, priority: 1 },
        { url: `${SITE_URL}/visual` },
        { url: `${SITE_URL}/3d` },
        { url: `${SITE_URL}/video` },
        { url: `${SITE_URL}/info` },
        ...seasons.map((season) => ({ url: `${SITE_URL}/season/${encodeURIComponent(season)}` })),
    ];
}
