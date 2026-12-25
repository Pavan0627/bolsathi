"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SCRIPTS: [RegExp, string][] = [
  [/\p{Script=Devanagari}/u, "hi-IN"], [/\p{Script=Bengali}/u, "bn-IN"], [/\p{Script=Gujarati}/u, "gu-IN"],
  [/\p{Script=Tamil}/u, "ta-IN"], [/\p{Script=Telugu}/u, "te-IN"], [/\p{Script=Kannada}/u, "kn-IN"],
  [/\p{Script=Malayalam}/u, "ml-IN"],
];

/** Splits mixed text so each part is read by a voice that knows its script. */
export function splitByLanguage(text: string, devanagari = "hi-IN") {
  const parts: { text: string; lang: string }[] = [];
  for (const word of text.split(/(?<=\s)/)) {
    const script = SCRIPTS.find(([pattern]) => pattern.test(word))?.[1];
    const lang = script === "hi-IN" ? devanagari : (script ?? "en-IN");
    const last = parts.at(-1);
    if (last && (last.lang === lang || !/\p{L}/u.test(word))) last.text += word;
    else parts.push({ text: word, lang });
  }
  return parts;
}

/** The share of target words that the browser recognised. Not a measure of accent. */
export function wordsHeard(target: string, heard: string) {
  const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);
  const available = words(heard);
  return words(target).map((word) => {
    const index = available.indexOf(word);
    if (index >= 0) available.splice(index, 1);
    return { word, heard: index >= 0 };
  });
}

type RecognitionEvent = { results: ArrayLike<{ isFinal: boolean; 0?: { transcript: string } }> };
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type RecognitionClass = new () => Recognition;

const recognitionClass = () => {
  const scope = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in your browser's address bar, then try again.",
  "audio-capture": "No microphone was found.",
  "no-speech": "I did not hear anything. Please try again.",
  network: "Speech recognition needs an internet connection.",
};

export function useSpeech(nativeLanguage?: string) {
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognition = useRef<Recognition>(null);
  const turn = useRef(0);

  const silence = useCallback(() => {
    turn.current += 1;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => {
    setCanListen(Boolean(recognitionClass()));
    return () => {
      recognition.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;
    silence();
    const current = turn.current;
    const parts = splitByLanguage(text, nativeLanguage === "mr" ? "mr-IN" : "hi-IN");
    const finish = () => { if (turn.current === current) setSpeaking(false); };
    parts.forEach((part, index) => {
      const utterance = new SpeechSynthesisUtterance(part.text);
      utterance.lang = part.lang;
      utterance.rate = 0.95;
      if (index === 0) utterance.onstart = () => { if (turn.current === current) setSpeaking(true); };
      if (index === parts.length - 1) utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    });
  }, [nativeLanguage, silence]);

  /** Starting to talk always stops the tutor, so the learner can interrupt. */
  const listen = useCallback((onFinal: (text: string) => void) => {
    const Recognizer = recognitionClass();
    if (!Recognizer) return;
    silence();
    recognition.current?.abort();
    setError("");
    setInterim("");
    const session = new Recognizer();
    recognition.current = session;
    let text = "";
    session.lang = "en-IN";
    session.interimResults = true;
    session.continuous = true;
    session.onresult = (event) => {
      text = Array.from(event.results, (result) => result[0]?.transcript ?? "").join(" ").replace(/\s+/g, " ").trim();
      setInterim(text);
    };
    session.onerror = (event) => {
      if (event.error !== "aborted") setError(ERRORS[event.error] ?? "Speech recognition stopped. Please try again.");
      if (event.error === "aborted") text = "";
    };
    session.onend = () => {
      if (recognition.current !== session) return;
      recognition.current = null;
      setListening(false);
      setInterim("");
      if (text) onFinal(text);
    };
    try {
      session.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setError("The microphone could not start. Please try again.");
    }
  }, [silence]);

  const stopListening = useCallback(() => recognition.current?.stop(), []);

  return { canListen, listening, speaking, interim, error, listen, stopListening, speak, silence };
}
