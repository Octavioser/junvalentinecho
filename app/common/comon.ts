'use server';
import { Artwork, MusicBlob } from "@/types";
import { put, del, head, list } from '@vercel/blob';
import { updateTag, unstable_cache, unstable_noStore } from 'next/cache';
import { assertAdmin, isAdmin } from './adminAuth';
import { publicArtworks } from './visibility';
import { hasMusicExtension } from './music';
// export const api = async (apiUrl: string) => {
//     try {
//         const fetchdata = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/${apiUrl}`, {
//             method: 'POST', // POST 요청
//             headers: {
//                 'Content-Type': 'application/json', // 요청 타입
//             },
//         });
//         // fetch 실패시 에러 처리
//         if (!fetchdata.ok) throw new Error(`HTTP Error: ${fetchdata.status}`);
//         // json 형태 변환시 에러 처리
//         return await (async () => {
//             try {
//                 return { ok: true, data: await fetchdata.json(), error: null, };
//             }
//             catch (error: any) {
//                 throw new Error(`json() Error status: ${fetchdata.status}`);
//             }
//         })();
//     } catch (error: any) {
//         console.log(error);
//         return {
//             ok: false,
//             data: null,
//             error: error.message || 'error',
//         };
//     }
// };

// 아래 저장·삭제 함수는 모두 관리자 로그인을 먼저 확인 (읽기 함수는 공개 페이지에서도 씀)
// 그림 파일 올리기는 브라우저에서 저장소로 바로 올림 (app/api/image/upload-token, 서버를 거치면 큰 파일을 못 받음)

// 이미지 삭제
export const delImage = async (url: string) => {
    await assertAdmin();
    try {
        if (!url) throw new Error("URL is required");
        await del(url);
    } catch {
        // ignore
    }
};



/**
 * ✅ 캐시 때문에 버전 파일을 쓰는 이유
 * - Vercel Blob의 공개 URL은 CDN/브라우저에 캐시됩니다.
 * - "같은 URL을 덮어쓰기"만 하면 캐시가 갱신되기까지 잠시(최소 수십 초) 이전 내용이 보일 수 있습니다.
 * - 그래서 매 저장마다 "파일명(=URL)을 새로" 만들어 캐시 키 자체를 바꿉니다.
 *   -> `${BASENAME}-${Date.now()}.json` 처럼 불변(immutable) URL을 생성하면, 항상 "즉시 최신"을 받게 됩니다.
 * - 읽을 때는 "가장 최근 버전의 URL"을 찾아 그걸 fetch 합니다.
 *
 * 🔐 서버 전용 API 주의
 * - `list/put/del`은 RW 토큰이 필요한 서버 전용입니다(라우트 핸들러/서버 액션/서버 컴포넌트 등에서만 사용).
 * - 클라이언트에서 직접 호출하지 마세요.
 */

const JSON_BASENAME = "artwork";
const JSON_PREFIX = "data/";

/**
 * ✅ 목록 조회를 캐시하는 이유
 * - 저장소의 `list()`와 `put()`은 "Advanced Operation"으로 세고, 무료 플랜은 30일에 2,000번까지입니다.
 *   넘으면 저장소 전체가 막혀서 사진·그림 목록이 모두 안 나옵니다.
 * - 그래서 공개 화면은 `list()` 결과를 서버에 캐시해 두고, 관리자가 저장·업로드·삭제할 때만 새로 조회합니다.
 * - 관리자 화면은 캐시를 거치지 않고 항상 저장소에서 바로 읽습니다 (오래된 목록으로 저장하면 최신 내용을 덮어쓰므로).
 */
const ARTWORKS_TAG = "artworks";
const MUSIC_TAG = "music";

// 안전망: 저장소를 이 서버 밖에서 고쳤을 때(로컬에서 저장한 내용을 실제 사이트가 볼 때, Vercel 화면에서 직접 고쳤을 때)는
// 캐시를 새로 고칠 방법이 없으므로, 이 시간이 지나면 한 번 다시 조회함
const LIST_MAX_AGE = 12 * 60 * 60; // 초 (12시간)

// 가장 최근 그림 목록 파일의 주소 (저장소 목록 조회 1번)
const findArtworkJsonUrl = async (): Promise<string | null> => {
    // 해당 경로 파일들 가져오기 
    const { blobs } = await list({ prefix: JSON_PREFIX });
    // json만 
    const jsons = blobs.filter(b => b.pathname.endsWith(".json"));
    if (jsons.length === 0) return null;
    // 최신순으로
    jsons.sort(
        (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
    return jsons[0].url;
};

// 그림 목록 파일 내용. 못 읽으면 던짐 (빈 목록을 돌려주면 그게 캐시에 남거나, 관리자가 빈 목록으로 저장하게 됨)
const fetchArtworkJson = async (url: string): Promise<Artwork[]> => {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`그림 목록 파일을 읽지 못했습니다 (${res.status})`);
    return await res.json();
};

const cachedArtworkJsonUrl = unstable_cache(findArtworkJsonUrl, ["artwork-json-url"], { tags: [ARTWORKS_TAG], revalidate: LIST_MAX_AGE });
// 파일 주소는 저장할 때마다 새로 생기고 한 번 만든 파일은 내용이 바뀌지 않으므로, 읽은 내용은 주소별로 계속 캐시
const cachedArtworkJson = unstable_cache(fetchArtworkJson, ["artwork-json"]);

export const writeList = async (artworkList: Artwork[]) => {
    await assertAdmin();
    // 1) 새 버전 업로드 (URL 바뀌므로 즉시 최신 보장)
    const ver = Date.now();
    const targetPath = `${JSON_PREFIX}${JSON_BASENAME}-${ver}.json`;
    // 데이터 넣기 
    const { pathname: newPath } = await put(targetPath, JSON.stringify(artworkList), {
        access: "public",
        contentType: "application/json",
    });
    // 공개 화면이 새 목록 파일을 찾도록 캐시를 바로 비움 (updateTag: 다음 요청부터 옛 값을 쓰지 않음. 서버 액션 안에서만 쓸 수 있음)
    updateTag(ARTWORKS_TAG);

    // 방금 올린 것을 제외하고 이전 것들은 나머지를 지워야 함
    const { blobs } = await list({ prefix: JSON_PREFIX });
    const oldJsons = blobs.filter(b => b.pathname.endsWith(".json") && b.pathname !== newPath);

    oldJsons.length && await del(oldJsons.map(b => b.pathname));
};


// 이미지 정보 데이터 가져오기 (공개 화면용: 저장소 조회를 캐시).
// 방문자에게는 화면에 나오는 그림만 돌려줌 (가려 둔 그룹, 아직 걸지 않은 그림은 뺌: common/visibility.ts). 로그인한 관리자는 전부 받음.
// 화면 쪽(layout)이 아니라 여기서 거르는 이유: 이 파일의 함수는 브라우저에서 바로 부를 수도 있어서(서버 액션), 여기서 걸러야 빠져나갈 길이 없음
export const getArtworks = async (): Promise<Artwork[]> => {
    unstable_noStore(); // 화면은 요청마다 새로 그림 (캐시하는 건 저장소 조회 결과뿐)
    const url = await cachedArtworkJsonUrl();
    if (!url) return [];
    // 파일을 못 읽어도(저장소 장애 등) 화면은 떠야 하므로 빈 전시장으로 보여 줌. 실패한 결과는 캐시에 남지 않아 다음 요청에 다시 읽음
    const all: Artwork[] = await cachedArtworkJson(url).catch((e) => { console.error(String(e)); return []; });
    return (await isAdmin()) ? all : publicArtworks(all);
};

// 이미지 정보 데이터 가져오기 (관리자 화면용: 캐시 없이 저장소에서 바로)
export const getArtworksFresh = async (): Promise<Artwork[]> => {
    await assertAdmin();
    const url = await findArtworkJsonUrl();
    return url ? await fetchArtworkJson(url) : [];
};

// 이미지 정보 추가하기
export const addArtwork = async (artwork: Artwork[], targetArtWork: Artwork): Promise<void> => {
    await assertAdmin();
    await writeList([...artwork, targetArtWork]);
};

// 이미지 정보 수정하기
export const updateArtwork = async (artwork: Artwork[], targetArtWork: Artwork): Promise<void> => {
    await assertAdmin();
    await writeList(artwork.map((item) => (item.id === targetArtWork.id ? targetArtWork : item)));
};

// 이미지 전체 정보 수정하기
export const updateAllArtwork = async (artwork: Artwork[]): Promise<void> => {
    await assertAdmin();
    await writeList([...artwork]);
};

// 이미지 정보 삭제하기
export const delArtwork = async (artwork: Artwork[], id: string): Promise<void> => {
    await assertAdmin();
    await writeList(artwork.filter((item) => item.id !== id));
};


/**
 * ✅ 음악 순서
 * - 관리자가 정한 순서는 음악 파일과 같은 폴더에 작은 파일(music/order-시각.json)로 둡니다. 내용은 음악 파일 경로를 순서대로 늘어놓은 것.
 *   같은 폴더라서 목록 조회 한 번으로 음악과 순서 파일을 같이 찾습니다 (조회 횟수가 늘지 않음).
 * - 그림 목록과 같은 이유로 저장할 때마다 새 이름으로 올리고 옛 파일을 지웁니다 (같은 주소를 덮어쓰면 옛 내용이 잠시 보임).
 * - 순서 파일에 없는 음악(순서를 정한 뒤 새로 올린 곡)은 뒤에 붙습니다.
 */
const MUSIC_PREFIX = "music/";
const MUSIC_ORDER_BASENAME = "order";

// 음악 파일들과 가장 최근 순서 파일의 주소 (저장소 목록 조회 1번). 음악은 저장소가 주는 순서(파일 이름순) 그대로
const listMusicFiles = async (): Promise<{ tracks: MusicBlob[]; orderUrl: string | null; }> => {
    // 해당 경로 파일들 가져오기
    const { blobs } = await list({ prefix: MUSIC_PREFIX });

    // 음악 파일만 (업로드 검사와 같은 기준: 확장자의 대소문자를 가리지 않음)
    const tracks = blobs.filter(blob => hasMusicExtension(blob.pathname)).map((e: any) => ({
        ...e,
        title: e.pathname.split('/')[1],
        id: e.url,
        uploadedAt: e.uploadedAt.toLocaleString()
    }));

    const orders = blobs
        .filter(blob => blob.pathname.endsWith('.json'))
        .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    return { tracks, orderUrl: orders[0]?.url ?? null };
};

// 순서 파일 내용 (음악 파일 경로를 순서대로). 못 읽으면 던짐
const fetchMusicOrder = async (url: string): Promise<string[]> => {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`음악 순서 파일을 읽지 못했습니다 (${res.status})`);
    const order = await res.json();
    return Array.isArray(order) ? order.filter((pathname) => typeof pathname === 'string') : [];
};

// 정해 둔 순서대로 세움. 순서 파일에 없는 음악은 원래 순서대로 뒤에 옴
const sortMusic = (tracks: MusicBlob[], order: string[]) => {
    const position = new Map(order.map((pathname, index) => [pathname, index]));
    return tracks
        .map((track, index) => ({ track, index }))
        .sort((a, b) => ((position.get(a.track.pathname) ?? Infinity) - (position.get(b.track.pathname) ?? Infinity)) || (a.index - b.index))
        .map(({ track }) => track);
};

// 순서 파일을 못 읽어도 음악은 나와야 하므로 그때는 원래 순서로 보여 줌
const readMusicOrder = async (read: (url: string) => Promise<string[]>, url: string | null) =>
    url ? await read(url).catch((e) => { console.error(String(e)); return [] as string[]; }) : [];

const cachedMusicFiles = unstable_cache(listMusicFiles, ["music-files"], { tags: [MUSIC_TAG], revalidate: LIST_MAX_AGE });
// 순서 파일도 저장할 때마다 주소가 새로 생기므로, 읽은 내용은 주소별로 계속 캐시 (읽기에 실패한 결과는 캐시에 남지 않음)
const cachedMusicOrder = unstable_cache(fetchMusicOrder, ["music-order"]);

// 음악 목록 (공개 화면용: 저장소 조회를 캐시)
export const getMusicList = async (): Promise<MusicBlob[]> => {
    const { tracks, orderUrl } = await cachedMusicFiles();
    return sortMusic(tracks, await readMusicOrder(cachedMusicOrder, orderUrl));
};

// 음악 목록 (관리자 화면용: 캐시 없이 저장소에서 바로)
export const getMusicListFresh = async (): Promise<MusicBlob[]> => {
    await assertAdmin();
    const { tracks, orderUrl } = await listMusicFiles();
    return sortMusic(tracks, await readMusicOrder(fetchMusicOrder, orderUrl));
};

// 음악 순서 저장 (음악 파일 경로를 새 순서대로)
export const saveMusicOrder = async (pathnames: string[]): Promise<void> => {
    await assertAdmin();
    if (!Array.isArray(pathnames) || !pathnames.every((pathname) => typeof pathname === 'string')) throw new Error("음악 순서가 올바르지 않습니다");

    const { pathname: newPath } = await put(`${MUSIC_PREFIX}${MUSIC_ORDER_BASENAME}-${Date.now()}.json`, JSON.stringify(pathnames), {
        access: "public",
        contentType: "application/json",
    });
    // 공개 화면이 새 순서 파일을 찾도록 캐시를 바로 비움
    updateTag(MUSIC_TAG);

    // 방금 올린 것 말고 예전 순서 파일은 지움
    const { blobs } = await list({ prefix: MUSIC_PREFIX });
    const oldOrders = blobs.filter(b => b.pathname.endsWith(".json") && b.pathname !== newPath);

    oldOrders.length && await del(oldOrders.map(b => b.pathname));
};

// 음악 파일은 브라우저에서 저장소로 바로 올리므로, 올린 뒤 이걸 불러서 공개 화면의 음악 목록 캐시를 비움
export const refreshMusicList = async (): Promise<void> => {
    await assertAdmin();
    updateTag(MUSIC_TAG);
};

// export const putMusic = async (file: File) => {
//     const pathname = `music/${file.name}`;
//     await put(pathname, file, {
//         access: 'public',
//         contentType: file.type || 'audio/mpeg'
//     });
// };

export const delMusic = async (pathname: string) => {
    await assertAdmin();
    await del(pathname);
    updateTag(MUSIC_TAG);
};
