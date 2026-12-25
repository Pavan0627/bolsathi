"use client";

import { useEffect, useRef, useState } from "react";
import { useApi } from "@/lib/api";
import { startLiveCall, type LiveState, type Said } from "@/lib/live";
import type { Features } from "@/lib/types";
import { TutorAvatar } from "./TutorAvatar";
import { ErrorNote } from "./ui";

export function LivePanel({ conversationId, onSaid, onCaption, onClose }: {
  conversationId: string;
  onSaid: (said: Said[]) => void;
  onCaption: (caption: Said | null) => void;
  onClose: (reason: string) => void;
}) {
  const features = useApi<Features>("/features");
  const [state, setState] = useState<LiveState | "ready">("ready");
  const [wantVideo, setWantVideo] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const call = useRef<Awaited<ReturnType<typeof startLiveCall>>>(undefined);
  const hangUp = useRef<AbortController>(null);
  useEffect(() => () => hangUp.current?.abort(), []);

  async function start() {
    setError("");
    setNotice("");
    const controller = new AbortController();
    hangUp.current = controller;
    try {
      call.current = await startLiveCall(conversationId, wantVideo ? video.current : null, {
        onState: setState, onCaption, onSaid, onVideo: setVideoOn, onNotice: setNotice,
        onEnded: (reason) => {
          call.current = undefined;
          onCaption(null);
          setState("ready");
          if (reason) onClose(reason);
        },
      }, controller.signal);
    } catch (reason) {
      setError((reason as Error).message);
      setState("ready");
    }
  }

  const active = state !== "ready";
  return (
    <div className="grid content-start gap-4">
      <div className={videoOn ? "relative overflow-hidden rounded-2xl bg-ink" : "hidden"}>
        <video ref={video} autoPlay playsInline aria-label="Video of your English teacher" className="aspect-video w-full object-cover" />
        <p className="absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1 text-sm font-medium text-white">{state === "speaking" ? "Speaking…" : "Listening to you…"}</p>
      </div>
      {!videoOn && <TutorAvatar state={state === "connecting" ? "thinking" : state === "ready" ? "idle" : state} />}
      <ErrorNote>{error}</ErrorNote>
      {notice && <p role="status" className="rounded-lg bg-marigold/25 px-4 py-3">{notice}</p>}
      {active ? (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn grow bg-brick hover:bg-brick/90" onClick={() => hangUp.current?.abort()}>{state === "connecting" ? "Connecting… Cancel" : "Hang up"}</button>
          <button type="button" className="btn-quiet" disabled={state === "connecting"} aria-pressed={muted} onClick={() => { call.current?.setMuted(!muted); setMuted(!muted); }}>{muted ? "Unmute me" : "Mute me"}</button>
        </div>
      ) : (
        <>
          {features.data?.video && (
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={wantVideo} onChange={(event) => setWantVideo(event.target.checked)} className="size-5 accent-leaf" />Show a realistic video teacher</label>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn grow" onClick={() => { setMuted(false); void start(); }}>Start live call</button>
            <button type="button" className="btn-quiet" onClick={() => onClose("")}>Back to turn by turn</button>
          </div>
        </>
      )}
      <p className="text-sm text-ink/70">Talk naturally and interrupt whenever you like. Headphones work best. During a call your voice goes to Google, and BolSathi stores only the text.</p>
    </div>
  );
}
