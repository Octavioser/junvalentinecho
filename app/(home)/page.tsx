import Gallery from "./Gallery";
// 홈 화면의 제목은 작가 이름만: 검색 결과에서 이 사이트의 제목으로 보이는 글자 (다른 화면은 "화면 이름 | 작가 이름")
export const metadata = { title: { absolute: 'Joonhyeok Daniel Cho' } };

const Home = () => {
    return <Gallery />;
};
export default Home;
