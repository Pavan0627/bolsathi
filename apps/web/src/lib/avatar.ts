import { joinBytes, toBase64 } from "./pcm";

export type AvatarAccess = { roomUrl: string; roomToken: string; audioUrl: string };

/** About half a second of 24 kHz audio. Smaller packets waste messages; bigger ones delay the lips. */
const PACKET_BYTES = 24_000;
const READY_TIMEOUT = 20_000;

/** Shows the video teacher and lip-syncs it to the audio passed to `speak`. */
export async function connectAvatar(access: AvatarAccess, video: HTMLVideoElement, events: {
  onSpeaking: (speaking: boolean) => void;
  onEnded: () => void;
}) {
  const { Room, RoomEvent } = await import("livekit-client"); // Loaded only when video is used.
  const room = new Room({ adaptiveStream: true });
  const socket = new WebSocket(access.audioUrl);
  let utterance = "";
  let waiting: Uint8Array[] = [];
  let closed = false;

  function close() {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    socket.close();
    void room.disconnect();
    video.srcObject = null;
  }
  const lost = () => {
    if (closed) return;
    close();
    events.onEnded();
  };
  const send = (type: string, extra: object = {}) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type, event_id: utterance || crypto.randomUUID(), ...extra }));
  };
  const heartbeat = setInterval(() => send("session.keep_alive"), 60_000);
  const flush = () => {
    if (waiting.length) send("agent.speak", { audio: toBase64(joinBytes(waiting)) });
    waiting = [];
  };

  try {
    await new Promise<void>((resolve, reject) => {
      let hasVideo = false;
      let connected = false;
      const check = () => { if (hasVideo && connected) resolve(); };
      setTimeout(() => reject(new Error("timeout")), READY_TIMEOUT);
      room.on(RoomEvent.TrackSubscribed, (track) => {
        track.attach(video);
        if (track.kind === "video") hasVideo = true;
        check();
      });
      socket.onmessage = ({ data }) => {
        const event = JSON.parse(String(data)) as { type?: string; state?: string };
        if (event.type === "session.state_updated" && event.state === "connected") { connected = true; check(); }
        if (event.type === "agent.speak_started") events.onSpeaking(true);
        if (event.type === "agent.speak_ended" || event.type === "agent.speak_interrupted") events.onSpeaking(false);
      };
      socket.onerror = socket.onclose = () => reject(new Error("audio socket closed"));
      room.connect(access.roomUrl, access.roomToken).catch(reject);
    });
  } catch (error) {
    close();
    throw error;
  }
  socket.onerror = socket.onclose = lost;
  room.on(RoomEvent.Disconnected, lost);

  return {
    speak(audio: Uint8Array) {
      utterance ||= crypto.randomUUID();
      waiting.push(audio);
      if (waiting.reduce((sum, part) => sum + part.length, 0) >= PACKET_BYTES) flush();
    },
    finish() {
      if (!utterance) return;
      flush();
      send("agent.speak_end");
      utterance = "";
    },
    interrupt() {
      waiting = [];
      send("agent.interrupt");
      utterance = "";
    },
    close,
  };
}

export type Avatar = Awaited<ReturnType<typeof connectAvatar>>;
