"use client";
import dynamic from "next/dynamic";
import { Component, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useArtworks } from "@/providers/ArtworksProvider";
import styles from "./gallery3d.module.css";
import { wallLayout } from "./wallLayout";
import { createMoveInput } from "./scene/input";

// three.js는 /3d에서만 불러옴. 로딩 표시는 아래 오버레이가 첫 화면이 그려질 때까지 계속 보여줌
const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

// WebGL을 못 쓰는 기기 등에서 페이지 전체가 깨지지 않게
class SceneBoundary extends Component<{ children: ReactNode; }, { failed: boolean; }> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() {
        return this.state.failed
            ? <div className={styles.message}><span>3D view is not available on this device</span></div>
            : this.props.children;
    }
}

const KEY_DIRECTION: Record<string, 1 | -1> = { KeyW: 1, ArrowUp: 1, KeyS: -1, ArrowDown: -1 };

// 조작 안내(처음 들어왔을 때 잠깐 보이는 글)
const HINT_SECONDS = 7;   // 아무것도 안 하면 이 시간 뒤에 사라짐
const SWIPE_START = 12;   // 손가락을 이만큼(px) 위아래로 밀면 "걸었다"로 침

// 이동은 휠(PC)·세로 스와이프(모바일), 그림을 누르면 그 앞으로 다가가기. 모두 CameraRig에서 처리하고 여기서는 키보드만 다룸
const Gallery3D = () => {

    const { artworks } = useArtworks();
    const { items, farZ } = useMemo(() => wallLayout(artworks), [artworks]);
    const [ready, setReady] = useState(false);
    const onReady = useCallback(() => setReady(true), []);
    const input = useRef(createMoveInput());

    // 조작 안내: 방이 다 그려지면 잠깐 보여 줌. 걷는 법(PC: 휠, 모바일: 위아래로 밀기)을 몰라서 입구에 서 있기만 하는 사람이 많았음.
    //  - 3D에 들어올 때마다(새로고침 포함) 매번 나옴. 본 적이 있는지는 기억해 두지 않음
    //  - 실제로 걸으면(휠·위아래로 밀기·방향키) 바로 사라지고, 아무것도 안 하면 HINT_SECONDS 뒤에 사라짐
    const [hint, setHint] = useState(false);
    const walked = useCallback(() => setHint(false), []);
    useEffect(() => {
        if (!ready) return;
        setHint(true);
        const timer = setTimeout(() => setHint(false), HINT_SECONDS * 1000);
        return () => clearTimeout(timer);
    }, [ready]);

    // 손가락으로 위아래로 밀었는지 (실제 이동은 CameraRig가 처리. 여기서는 안내를 치울 때만 봄)
    const touchStart = useRef<{ id: number; x: number; y: number; } | null>(null);
    const pointerDown = (e: React.PointerEvent) => {
        if (e.pointerType !== 'mouse') touchStart.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const pointerMove = (e: React.PointerEvent) => {
        const start = touchStart.current;
        if (!start || start.id !== e.pointerId) return;
        const dx = Math.abs(e.clientX - start.x), dy = Math.abs(e.clientY - start.y);
        if (dy < SWIPE_START || dy < dx) return;
        touchStart.current = null;
        walked();
    };

    const press = useCallback((id: string, dir: 1 | -1) => {
        input.current.held.set(id, dir);
        input.current.wake();
        walked();
    }, [walked]);
    const release = useCallback((id: string) => { input.current.held.delete(id); }, []);

    // 키보드: e.code 기준이라 한글 입력 상태(ㅈ/ㄴ)에서도 W/S가 동작
    useEffect(() => {
        const keyDown = (e: KeyboardEvent) => {
            // Esc: 다가가 있던 그림 앞에서 물러남
            if (e.code === 'Escape') { input.current.focus = null; input.current.wake(); return; }
            const dir = KEY_DIRECTION[e.code];
            if (!dir || e.ctrlKey || e.metaKey || e.altKey) return;
            e.preventDefault();
            if (!e.repeat) press(e.code, dir);
        };
        const keyUp = (e: KeyboardEvent) => { if (KEY_DIRECTION[e.code]) release(e.code); };
        const stopAll = () => input.current.held.clear();
        const visibility = () => { if (document.hidden) stopAll(); };

        window.addEventListener('keydown', keyDown);
        window.addEventListener('keyup', keyUp);
        window.addEventListener('blur', stopAll);
        window.addEventListener('pagehide', stopAll);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            window.removeEventListener('keydown', keyDown);
            window.removeEventListener('keyup', keyUp);
            window.removeEventListener('blur', stopAll);
            window.removeEventListener('pagehide', stopAll);
            document.removeEventListener('visibilitychange', visibility);
            stopAll();
        };
    }, [press, release]);

    return (
        <div className={styles.container} onContextMenu={e => e.preventDefault()}
            onWheel={walked} onPointerDown={pointerDown} onPointerMove={pointerMove}>
            <SceneBoundary>
                <Scene items={items} farZ={farZ} input={input} onReady={onReady} />
                {!ready && <div className={styles.loading}><span>...Loading</span></div>}
            </SceneBoundary>
            <div className={styles.vignette} />
            {/* 조작 안내. 마우스를 쓰는 기기와 손가락으로 쓰는 기기에 맞는 글 중 하나만 보임 (gallery3d.module.css) */}
            <div className={`${styles.hint} ${hint ? styles.hintShown : ''}`} aria-hidden={!hint}>
                <div className={styles.hintMouse}>
                    <span>Scroll to walk through the room</span>
                    <span className={styles.hintMore}>Drag to look around · Click a work to step closer</span>
                </div>
                <div className={styles.hintTouch}>
                    <span>Swipe up or down to walk through the room</span>
                    <span className={styles.hintMore}>Swipe sideways to look around · Tap a work to step closer</span>
                </div>
            </div>
        </div>
    );
};

export default Gallery3D;
