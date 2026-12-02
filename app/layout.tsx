import "../styles/global.css";
import { Inter } from "next/font/google";
import Nav from "./(navigation)/navigation";
import GlobalPlayer from "./components/Player/GlobalPlayer";
import SiteAnalytics from "./components/SiteAnalytics/SiteAnalytics";
import { getArtworks, getMusicList } from "@/common/comon";
import { ArtworksProvider } from './providers/ArtworksProvider';
import { SITE_URL, SITE_NAME, SITE_SHORT_NAME, SITE_DESCRIPTION, SITE_COLOR } from "@/common/site";

const inter = Inter({
  subsets: ["latin"], // 필요 subset 선택 (latin, latin-ext, etc.)
  display: "swap",    // 렌더링 최적화
  weight: '300',
});

// 검색 엔진과 공유 미리보기(카카오톡·인스타그램 등)에 알려 주는 정보
export const metadata: Metadata = {
  // 아래의 상대 주소들을 이 대표 주소에 이어 붙임
  metadataBase: new URL(SITE_URL),
  title: {
    template: `%s | ${SITE_NAME}`,
    default: SITE_NAME, // 제목을 따로 정하지 않은 화면
  },
  description: SITE_DESCRIPTION,
  // 화면마다의 대표 주소. 같은 화면이 여러 주소(예전 vercel.app 주소, ?id=… 가 붙은 주소)로 열려도 검색 엔진이 대표 주소 하나로 침
  alternates: { canonical: './' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  // 아이폰에서 "홈 화면에 추가"할 때 아이콘 밑에 나오는 이름 (안드로이드는 app/manifest.ts의 short_name).
  // capable: false = 홈 화면 아이콘을 눌러도 평소처럼 브라우저에서 열림 (app/manifest.ts의 display 'browser'와 같은 뜻.
  // 적지 않으면 Next가 "앱처럼 주소창 없이 열기" 표시를 붙임)
  appleWebApp: { title: SITE_SHORT_NAME, capable: false },
};

// 아이콘 파일은 Next가 정해 둔 이름으로 app 폴더에 두면 저절로 연결됨:
//  favicon.ico(브라우저 탭·즐겨찾기), icon.png(큰 파비콘·구글 검색 결과), apple-icon.png(아이폰 홈 화면),
//  opengraph-image.png(주소를 카카오톡·인스타그램·문자에 붙였을 때 뜨는 그림. 1200×630, CHO 그림을 가운데에 놓고 좌우를 배경색으로 채운 것)
// 아이폰은 즐겨찾기·책갈피 아이콘을 받을 때 화면에 적힌 주소가 아니라 정해진 주소(/apple-touch-icon.png,
// /apple-touch-icon-precomposed.png)를 바로 찾기도 해서, 같은 그림을 public 폴더에 그 이름으로도 넣어 둠 (apple-icon.png를 바꾸면 그 둘도 같이 바꿀 것)
// 모바일 브라우저의 주소창 색: 사이트 배경색과 같게
export const viewport: Viewport = {
  themeColor: SITE_COLOR,
};

import { Metadata, Viewport } from "next";
import { unstable_noStore } from "next/cache";
export default async function RootLayout({ children }: { children: React.ReactNode; }) {
  // 화면은 요청마다 새로 그림. 빌드할 때 미리 그려 보는 단계는 여기서 멈추므로, 배포할 때마다 저장소를 조회하지 않음
  unstable_noStore();

  // 음악 목록을 못 받아와도 화면은 떠야 하므로, 그때는 빈 목록으로 플레이어만 비움
  // 그림 목록: 방문자에게는 화면에 나오는 그림만 옴 (getArtworks가 거름)
  const [artworks, musicList] = await Promise.all([
    getArtworks(),
    getMusicList().catch((e) => { console.error(e); return []; }),
  ]);
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body>
        <div className="layoutRoot">
          <Nav />
          <ArtworksProvider initialArtworks={artworks}>
            <div className="childContainer">{children}</div>
          </ArtworksProvider>
          {/* 플레이어는 페이지 밖(레이아웃)에 둬야 다른 화면으로 옮겨도 노래가 이어짐 */}
          <GlobalPlayer musicList={musicList} />
        </div>
        {/* 접속자 집계 (화면에는 아무것도 그리지 않음) */}
        <SiteAnalytics />
      </body>
    </html>
  );
}
