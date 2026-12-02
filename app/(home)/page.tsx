import Gallery from "./Gallery";
import { SITE_URL, SITE_NAME, SITE_SHORT_NAME } from "@/common/site";
// 홈 화면의 제목은 작가 이름만: 검색 결과에서 이 사이트의 제목으로 보이는 글자 (다른 화면은 "화면 이름 | 작가 이름")
export const metadata = { title: { absolute: 'Joonhyeok Daniel Cho' } };

// 검색 엔진에게 "이 사이트의 이름"과 "작가가 누구인지"를 알려 주는 정보 (화면에는 보이지 않음).
// 구글은 홈 화면에 적힌 이 정보로 검색 결과의 사이트 이름(주소 대신 나오는 이름)을 정함.
//  - WebSite: 사이트 이름과 줄인 이름
//  - Person: 작가 이름, 하는 일, 본인 계정(인스타그램)
const SITE_INFO = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
        { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, alternateName: SITE_SHORT_NAME },
        {
            "@type": "Person", "@id": `${SITE_URL}/#person`, name: SITE_NAME, url: `${SITE_URL}/`,
            jobTitle: "Painter and musician",
            sameAs: ["https://www.instagram.com/hotshower22/"],
        },
    ],
});

const Home = () => {
    return <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_INFO }} />
        <Gallery />
    </>;
};
export default Home;
