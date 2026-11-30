import { Fragment } from "react";
import styles from "./info.module.css";
import { STAGE, DIALOGUE, AUTHOR, BIO } from "./text";

export const metadata = { title: 'cv/bio' };

// 글을 낱말마다 span으로 나눠 그림 (이유는 info.module.css의 .inner 설명 참고).
// 낱말 사이에는 보통 빈칸을 두어서 줄이 화면 폭에 맞게 저절로 꺾임.
// italic: 글 전체를 기울임. *별표*로 감싼 낱말은 그 낱말만 기울임
const Words = ({ text, italic }: { text: string, italic?: boolean; }) =>
    text.split(' ').map((word, i) => {
        const marked = word.length > 2 && word.startsWith('*') && word.endsWith('*');
        return (
            <Fragment key={i}>
                {i > 0 && ' '}
                <span className={italic || marked ? styles.italic : undefined}>{marked ? word.slice(1, -1) : word}</span>
            </Fragment>
        );
    });

// cv/bio 화면: 글(Simone Molinari가 쓴 대화 글) → 작가 소개 → 인스타그램 링크.
// 한 단으로 위에서 아래로 이어 적음. PC는 넘기지 않고 한 화면에 다 보이게 폭을 화면 높이에 맞추고(info.module.css의 .inner),
// 모바일과 낮은 창은 화면 안에서 넘겨 봄.
// 저작권 문구는 화면 맨 아래 가운데에 따로 붙여 둠 (넘겨도 그 자리에 있음)
const Info = () =>
    <div className={styles.container}>
        <div className={styles.scroll}>
            <div className={styles.inner}>
                <p className={styles.stage}><Words text={STAGE} italic /></p>
                {DIALOGUE.map(([speaker, line], i) =>
                    <p key={i}><Words text={`${speaker} — ${line}`} /></p>)}
                <p className={styles.author}><Words text={AUTHOR} italic /></p>
                <p className={styles.bio}><Words text={BIO} /></p>
                <p className={styles.links}>
                    {/* 새 탭으로 열어서 이 탭의 노래는 계속 나오게 */}
                    <a href="https://www.instagram.com/hotshower22/" target="_blank" rel="noopener noreferrer">
                        <span>Instagram</span>
                    </a>
                </p>
            </div>
        </div>
        {/* 저작권 문구. 연도는 화면을 그리는 때의 해가 들어가서, 해가 바뀌면 저절로 바뀜 */}
        <div className={styles.copyright}>
            <span>© {new Date().getFullYear()} Joonhyeok Daniel Cho. All rights reserved.</span>
        </div>
    </div>;

export default Info;
