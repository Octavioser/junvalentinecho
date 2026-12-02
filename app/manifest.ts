import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_SHORT_NAME, SITE_DESCRIPTION, SITE_COLOR } from "@/common/site";

// /manifest.webmanifest: 휴대폰에서 "홈 화면에 추가"할 때 쓰는 정보 (아이콘, 아이콘 밑에 나오는 이름, 색).
// 주로 안드로이드(크롬)가 읽음. 아이폰은 app/apple-icon.png 와 layout.tsx의 appleWebApp.title 을 씀.
// display 'browser': 홈 화면 아이콘을 눌러도 평소처럼 브라우저에서 열림 (앱처럼 주소창 없이 띄우지 않음: 뒤로 가기·주소 복사를 그대로 쓸 수 있게)
// 아이콘 파일은 public/icons 에 있고, 받은 원본 그림(1024×1024 "CHO")을 크기만 줄인 것.
//  - maskable: 안드로이드가 아이콘을 동그랗게 잘라도 글자가 잘리지 않게 그림을 72%로 줄이고 둘레를 배경색으로 채운 판
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: SITE_NAME,
        short_name: SITE_SHORT_NAME,
        description: SITE_DESCRIPTION,
        start_url: "/",
        display: "browser",
        background_color: SITE_COLOR,
        theme_color: SITE_COLOR,
        icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
