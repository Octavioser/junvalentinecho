// 음악 파일로 치는 이름: mp3 또는 wav로 끝나는 것. 확장자의 대소문자는 가리지 않음 (Song.MP3도 음악).
// 올릴 때의 검사(api/music/upload-token)와 목록에 보여 줄 때의 검사(common/comon.ts)가 이 함수 하나를 같이 씀:
// 두 검사가 다르면, 올라가기는 하는데 목록에는 안 나와서 관리자 화면에서 지울 수도 없는 파일이 생김
export const hasMusicExtension = (name: string) => /[.](mp3|wav)$/i.test(name);
