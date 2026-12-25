import { api } from "./api";
import { connectAvatar, type Avatar, type AvatarAccess } from "./avatar";
import { decodePcm, encodePcm, fromBase64, toBase64 } from "./pcm";

export type LiveState = "connecting" | "listening" | "speaking";
export type Said = { role: "user" | "assistant"; content: string };
type Events = {
  onState: (state: LiveState) => void;
  onCaption: (caption: Said | null) => void;
  /** Called after each exchange with what both sides said. */
  onSaid: (said: Said[]) => void;
  onVideo: (visible: boolean) => void;
  onNotice: (message: string) => void;
  onEnded: (reason: string) => void;
};
type ServerMessage = {
  setupComplete?: object;
  goAway?: object;
  serverContent?: {
    modelTurn?: { parts?: { inlineData?: { data?: string } }[] };
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
};

const MIC_RATE = 16_000;
const VOICE_RATE = 24_000;

/** Collects streamed words into one message per speaker per turn. */
export function createTranscript() {
  const text = { user: "", assistant: "" };
  return {
    add(role: Said["role"], piece: string): Said {
      text[role] += piece;
      return { role, content: text[role].trim() };
    },
    take(): Said[] {
      const said = (["user", "assistant"] as const).map((role) => ({ role, content: text[role].trim().slice(0, 4000) })).filter((item) => item.content);
      text.user = text.assistant = "";
      return said;
    },
  };
}

/** Runs until `signal` is aborted, the time limit is reached or the connection drops. */
export async function startLiveCall(conversationId: string, video: HTMLVideoElement | null, events: Events, signal: AbortSignal) {
  events.onState("connecting");
  let microphone: MediaStream;
  try {
    microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch {
    throw new Error("The microphone is blocked or missing. Allow it in your browser's address bar, then try again.");
  }

  const input = new AudioContext({ sampleRate: MIC_RATE });
  const output = new AudioContext({ sampleRate: VOICE_RATE });
  const playing = new Set<AudioBufferSourceNode>();
  const transcript = createTranscript();
  let socket: WebSocket | undefined;
  let avatar: Avatar | undefined;
  let callId: string | undefined;
  let playAt = 0;
  let muted = false;
  let stopped = false;

  function stop(reason = "") {
    if (stopped) return;
    stopped = true;
    socket?.close(1000);
    avatar?.close();
    microphone.getTracks().forEach((track) => track.stop());
    void input.close();
    void output.close();
    const said = transcript.take();
    if (said.length) events.onSaid(said);
    if (callId) api(`/live-calls/${callId}/end`, "POST").catch(() => {});
    events.onVideo(false);
    events.onEnded(reason);
  }

  signal.addEventListener("abort", () => stop());
  if (signal.aborted) stop();

  function silence() {
    for (const source of playing) source.stop();
    playing.clear();
    playAt = 0;
    avatar?.interrupt();
  }

  function play(audio: Uint8Array) {
    if (avatar) return avatar.speak(audio);
    const samples = decodePcm(audio);
    if (!samples.length) return;
    const buffer = output.createBuffer(1, samples.length, VOICE_RATE);
    buffer.copyToChannel(samples, 0);
    const source = output.createBufferSource();
    source.buffer = buffer;
    source.connect(output.destination);
    source.onended = () => {
      playing.delete(source);
      if (!playing.size && !stopped) events.onState("listening");
    };
    playAt = Math.max(playAt, output.currentTime + 0.05);
    source.start(playAt);
    playAt += buffer.duration;
    playing.add(source);
    events.onState("speaking");
  }

  function receive({ serverContent: content, goAway }: ServerMessage) {
    if (goAway) return stop("The call reached its time limit. Start another to continue.");
    if (!content) return;
    if (content.inputTranscription?.text) events.onCaption(transcript.add("user", content.inputTranscription.text));
    if (content.outputTranscription?.text) events.onCaption(transcript.add("assistant", content.outputTranscription.text));
    for (const part of content.modelTurn?.parts ?? []) if (part.inlineData?.data) play(fromBase64(part.inlineData.data));
    if (content.interrupted) {
      silence();
      events.onState("listening");
    }
    if (content.turnComplete || content.interrupted) {
      avatar?.finish();
      const said = transcript.take();
      if (said.length) events.onSaid(said);
      events.onCaption(null);
    }
  }

  try {
    const [session] = await Promise.all([
      api<{ url: string; model: string; callId: string }>(`/conversations/${conversationId}/live`, "POST"),
      input.audioWorklet.addModule("/mic-worklet.js"),
      output.resume(),
    ]);
    callId = session.callId;
    if (stopped) return undefined;

    if (video) {
      try {
        const access = await api<AvatarAccess>(`/live-calls/${callId}/avatar`, "POST");
        avatar = await connectAvatar(access, video, {
          onSpeaking: (speaking) => events.onState(speaking ? "speaking" : "listening"),
          onEnded: () => {
            avatar = undefined;
            events.onVideo(false);
            events.onNotice("The video session ended. The call continues with voice.");
          },
        });
        if (stopped) avatar.close();
        else events.onVideo(true);
      } catch {
        events.onNotice("The video teacher could not start, so this call is voice only.");
      }
    }

    if (stopped) return undefined;
    const ws = new WebSocket(session.url);
    socket = ws;
    ws.binaryType = "arraybuffer"; // Decoded at once, so messages stay in order.
    const decoder = new TextDecoder();
    const send = (message: object) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message)); };
    await new Promise<void>((resolve, reject) => {
      const failed = () => reject(new Error("The live call could not connect. Please try again."));
      const timer = setTimeout(failed, 15_000);
      ws.onopen = () => send({ setup: { model: session.model } }); // The token already holds the full setup.
      ws.onerror = ws.onclose = failed;
      ws.onmessage = ({ data }) => {
        const message = JSON.parse(typeof data === "string" ? data : decoder.decode(data as ArrayBuffer)) as ServerMessage;
        if (message.setupComplete) {
          clearTimeout(timer);
          resolve();
        } else receive(message);
      };
    });
    ws.onerror = null;
    ws.onclose = () => stop("The call was disconnected.");
    if (stopped) return undefined;

    const mic = new AudioWorkletNode(input, "mic-worklet", { numberOfOutputs: 0 });
    mic.port.onmessage = ({ data }) => {
      const samples = data as Float32Array;
      if (muted) samples.fill(0); // Silence keeps the connection alive while muted.
      send({ realtimeInput: { audio: { data: toBase64(encodePcm(samples)), mimeType: `audio/pcm;rate=${MIC_RATE}` } } });
    };
    input.createMediaStreamSource(microphone).connect(mic);
    await input.resume();
    send({ realtimeInput: { text: "The learner has joined the call. Greet them in one short sentence and ask your question." } });
    events.onState("listening");
  } catch (error) {
    if (stopped) return undefined; // Hanging up while connecting is not an error.
    stop();
    throw error;
  }
  return { setMuted: (value: boolean) => { muted = value; } };
}
