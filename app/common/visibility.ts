import { Artwork } from "@/types";
import { hiddenGroupIds } from "./order";
import { seasonCovers } from "./season";

// 방문자 화면에 실제로 나오는 그림만 고름. 방문자에게는 이 목록만 보냄 (app/layout.tsx).
// 그림 목록은 통째로 방문자 브라우저에 전달되므로, 화면에서만 숨기면 그림 정보와 파일 주소는 그대로 볼 수 있음.
// 그래서 어느 화면에도 나오지 않는 그림(홈에서 가려 둔 그룹, 등록만 해 두고 아직 걸지 않은 그림)은 서버에서 뺌.
//
// 화면에 나오는 그림 = 아래 중 하나라도 해당하는 그림
//  - 홈: 그룹에 들어 있고, 그 그룹을 가려 두지 않음
//  - 3D: 벽에 걸려 있음 (wallOrder가 있음)
//  - 2D: 2D 화면에 나오는 시즌(대표 그림이 있는 시즌)에 들어 있음
// 홈에서 가린 그룹의 그림이라도 2D나 3D에 나오면 남겨 둠 (가리기는 홈 화면에만 해당). 그 그림은 가리기 표시가 그대로 있어서 홈에서는 계속 가려짐
export const publicArtworks = (artworks: Artwork[]) => {
    const hidden = hiddenGroupIds(artworks);
    const seasons = new Set(seasonCovers(artworks).map(({ season }) => season));
    return artworks.filter(({ galleryId, wallOrder, season }) =>
        (!!galleryId && !hidden.has(galleryId))
        || wallOrder != null
        || (!!season && seasons.has(season)));
};
