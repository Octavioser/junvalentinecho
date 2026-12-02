// 사이트의 대표 주소·이름·소개 글. 검색 엔진에 알려 주는 정보(제목, 소개, 대표 주소, 사이트맵)에 씀.

// 대표 주소: 산 도메인의 www 주소. (joonhyeokdaniel.com 으로 들어오면 Vercel이 이 주소로 넘김: Vercel의 Domains 설정)
// 검색 엔진에는 이 주소 하나를 대표로 알림.
// 예전 주소(junvalentinecho.vercel.app)는 Vercel의 Domains 목록에 들어 있을 때만 열림 (2026-12-02에 확인했을 때는 목록에서 빠져서 열리지 않았음)
export const SITE_URL = "https://www.joonhyeokdaniel.com";

export const SITE_NAME = "Joonhyeok Daniel Cho";

// 휴대폰 홈 화면에 추가했을 때 아이콘 밑에 나오는 이름
export const SITE_SHORT_NAME = "CHO";

// 사이트의 배경색(거의 흰색, styles/global.css의 body 배경과 같은 값). 모바일 브라우저의 주소창 색과 아이콘 배경에 씀
export const SITE_COLOR = "#fdfdfd";

// 검색 결과에서 제목 아래에 나오는 소개 글 (cv/bio의 작가 소개를 줄인 것)
export const SITE_DESCRIPTION = "Joonhyeok Daniel Cho (b. 1997, Seoul) is a painter and musician based in Vienna. Paintings, installations, video and sound.";
