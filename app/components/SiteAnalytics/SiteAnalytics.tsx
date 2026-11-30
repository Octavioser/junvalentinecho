'use client';

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// 접속자 집계 (Vercel Web Analytics). 화면이 열릴 때마다 "어느 화면이 열렸다"만 Vercel에 알림. 쿠키를 쓰지 않아서 동의 배너가 필요 없음.
// - Vercel 프로젝트의 Analytics 탭에서 Enable을 눌러야 집계가 시작되고, 숫자도 그 탭에서 봄 (일별 방문자, 많이 본 화면, 유입 경로, 나라, 기기)
// - 실제 사이트에서만 보냄 (로컬 개발 서버에서는 보내지 않음)
// - 관리자 화면(/hotshower-engineering …)은 방문자가 아니라서 집계에서 뺌
// 이 파일이 따로 있는 이유: 걸러 내는 함수(beforeSend)는 브라우저에서 도는 쪽('use client')에서만 넘길 수 있음
const skipAdmin = (event: BeforeSendEvent) =>
    new URL(event.url, window.location.href).pathname.startsWith('/hotshower-engineering') ? null : event;

const SiteAnalytics = () => <Analytics beforeSend={skipAdmin} />;

export default SiteAnalytics;
