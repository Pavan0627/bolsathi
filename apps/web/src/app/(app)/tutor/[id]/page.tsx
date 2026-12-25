"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState, type FormEvent } from "react";
import { LivePanel } from "@/components/LivePanel";
import { ReportView } from "@/components/ReportView";
import { TutorAvatar, type TutorState } from "@/components/TutorAvatar";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { useMe } from "@/lib/me";
import { useSpeech } from "@/lib/speech";
import type { Said } from "@/lib/live";
import type { Conversation, Features, Message, Report } from "@/lib/types";

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { me } = useMe();
  const { data, error, reload, setData } = useApi<Conversation>(`/conversations/${encodeURIComponent(id)}`);
  const speech = useSpeech(me.preferences?.nativeLanguage);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [ending, setEnding] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failure, setFailure] = useState("");
  const [liveMode, setLiveMode] = useState(false);
  const [caption, setCaption] = useState<Said | null>(null);
  const features = useApi<Features>("/features");
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const log = useRef<HTMLOListElement>(null);
  const count = data?.messages.length ?? 0;
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [count, pending, speech.interim, caption]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    speech.silence();
    setPending(content);
    setDraft("");
    setFailure("");
    try {
      const { messages } = await api<{ messages: Message[] }>(`/conversations/${id}/messages`, "POST", { content });
      setData((old) => old && { ...old, messages: [...old.messages, ...messages] });
      const reply = messages.at(-1);
      if (reply && !muted) speech.speak(reply.content);
    } catch (reason) {
      setFailure((reason as Error).message);
      setDraft(content);
    }
    setPending("");
  }

  /** Saved one at a time, so the transcript keeps its order. */
  function saveSaid(messages: Said[]) {
    saving.current = saving.current.then(async () => {
      const result = await api<{ messages: Message[] }>(`/conversations/${id}/transcript`, "POST", { messages });
      setData((old) => old && { ...old, messages: [...old.messages, ...result.messages] });
    }).catch((reason: Error) => setFailure(`Part of the call was not saved. ${reason.message}`));
  }

  async function end() {
    speech.silence();
    setLiveMode(false);
    setEnding(true);
    setFailure("");
    try {
      // Closing the call saves its last words; wait a moment for that to be queued, then for it to finish.
      await new Promise((resolve) => setTimeout(resolve, 50));
      await saving.current;
      const { report } = await api<{ report: Report | null }>(`/conversations/${id}/end`, "POST");
      setData((old) => old && { ...old, ended: true, report });
    } catch (reason) {
      setFailure((reason as Error).message);
    }
    setEnding(false);
  }

  if (error) return <ErrorNote retry={reload}>{error.message}</ErrorNote>;
  if (!data) return <Loading />;

  const state: TutorState = speech.listening ? "listening" : pending ? "thinking" : speech.speaking ? "speaking" : "idle";
  const latest = data.messages.findLast((message) => message.role === "assistant");
  const transcript = (
    <ol ref={log} aria-label="Conversation" aria-live="polite" className="grid max-h-[26rem] content-start gap-3 overflow-y-auto pr-1">
      {data.messages.map((message) => (
        <li key={message.id} className={`max-w-[88%] rounded-xl px-4 py-2.5 ${message.role === "user" ? "justify-self-end bg-leaf text-white" : "justify-self-start border border-ink/12 bg-card"}`}>
          <span className="sr-only">{message.role === "user" ? "You: " : "Sathi: "}</span>{message.content}
        </li>
      ))}
      {caption && <li className={`max-w-[88%] rounded-xl px-4 py-2.5 ${caption.role === "user" ? "justify-self-end bg-leaf/70 text-white" : "justify-self-start border border-dashed border-ink/25"}`}>{caption.content}</li>}
      {(pending || speech.interim) && <li className="max-w-[88%] justify-self-end rounded-xl bg-leaf/70 px-4 py-2.5 text-white">{pending || speech.interim}</li>}
    </ol>
  );

  if (data.ended) {
    return (
      <div className="mx-auto grid max-w-3xl gap-8">
        <PageTitle title={data.title}>{data.objective}</PageTitle>
        {data.report ? <ReportView report={data.report} /> : <p>This conversation ended before you said anything, so there is no report.</p>}
        <Link href="/tutor" className="btn justify-self-start">Start another conversation</Link>
        <section><h2 className="mb-3 text-xl font-bold">Transcript</h2>{transcript}</section>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title={data.title}>{data.objective}</PageTitle>
        <button type="button" className="btn-quiet mb-6" disabled={ending || Boolean(pending)} onClick={end}>{ending ? "Writing your report…" : "End and get report"}</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {liveMode ? (
          <LivePanel conversationId={id} onSaid={saveSaid} onCaption={setCaption} onClose={(reason) => { setLiveMode(false); setFailure(reason); }} />
        ) : <div className="grid content-start gap-4">
          <TutorAvatar state={state} />
          {features.data?.live && <button type="button" className="btn-quiet" disabled={Boolean(pending) || ending} onClick={() => { speech.silence(); setLiveMode(true); }}>Switch to a live call</button>}
          <div className="flex flex-wrap gap-3">
            {speech.canListen && (
              <button type="button" className="btn grow" disabled={Boolean(pending) || ending} onClick={() => speech.listening ? speech.stopListening() : speech.listen(send)}>
                {speech.listening ? "I'm done, send" : "Tap to speak"}
              </button>
            )}
            <button type="button" className="btn-quiet" onClick={() => latest && speech.speak(latest.content)}>Hear again</button>
            <button type="button" className="btn-quiet" aria-pressed={muted} onClick={() => { speech.silence(); setMuted(!muted); }}>{muted ? "Unmute" : "Mute"}</button>
          </div>
          <p className="text-sm text-ink/70">
            {speech.canListen ? "Your browser turns speech into text, and may use its maker's online service to do it. BolSathi stores only the text." : "Speaking needs Chrome or Edge. Here you can type instead."}
          </p>
        </div>}
        <div className="grid content-start gap-4">
          {transcript}
          <ErrorNote>{failure || speech.error}</ErrorNote>
          {!liveMode && <form onSubmit={(event: FormEvent) => { event.preventDefault(); void send(draft); }} className="flex gap-2">
            <input aria-label="Type your message" placeholder="Or type here" value={draft} maxLength={2000} onChange={(event) => setDraft(event.target.value)} className="field mt-0" />
            <button className="btn" disabled={!draft.trim() || Boolean(pending) || ending}>Send</button>
          </form>}
        </div>
      </div>
    </>
  );
}
