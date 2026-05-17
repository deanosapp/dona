"use client";

import { ArrowLeft, Mic, MicOff, PhoneOff } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type VoiceState = "idle" | "connecting" | "listening" | "speaking" | "error";

export function VoiceClient() {
  const [state, setState] = useState<VoiceState>("idle");
  const [status, setStatus] = useState("Opening voice...");
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const handleToolCall = useCallback(async (event: Record<string, unknown>) => {
    const callId = String(event.call_id ?? event.item_id ?? "");
    const name = String(event.name ?? "");
    const args =
      typeof event.arguments === "string" && event.arguments
        ? JSON.parse(event.arguments)
        : {};

    const response = await fetch("/api/tools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, args }),
    });
    const result = await response.json();

    channelRef.current?.send(
      JSON.stringify({
        type: "conversation.item.create",
        item: {
          type: "function_call_output",
          call_id: callId,
          output: JSON.stringify(result),
        },
      }),
    );
    channelRef.current?.send(JSON.stringify({ type: "response.create" }));
  }, []);

  const stop = useCallback(() => {
    peerRef.current?.getSenders().forEach((sender) => sender.track?.stop());
    streamRef.current?.getTracks().forEach((track) => track.stop());
    peerRef.current?.close();
    peerRef.current = null;
    channelRef.current = null;
    streamRef.current = null;
    setState("idle");
  }, []);

  const start = useCallback(async () => {
    if (peerRef.current) return;
    setState("connecting");
    setStatus("Opening a realtime line...");

    try {
      const getUserMedia = navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);
      if (!getUserMedia) {
        throw new Error(
          "This browser cannot access the microphone here. Open Dona on http://localhost:3000, or use HTTPS when testing from your phone.",
        );
      }

      if (!window.isSecureContext) {
        throw new Error(
          "Microphone access requires a secure page. Use http://localhost:3000 on this computer, or deploy/use HTTPS for phone testing.",
        );
      }

      const peer = new RTCPeerConnection();
      peerRef.current = peer;

      const audio = document.createElement("audio");
      audio.autoplay = true;
      audioRef.current = audio;
      peer.ontrack = (event) => {
        audio.srcObject = event.streams[0];
      };

      const stream = await getUserMedia({ audio: true });
      streamRef.current = stream;
      for (const track of stream.getAudioTracks()) {
        peer.addTrack(track, stream);
      }

      const channel = peer.createDataChannel("oai-events");
      channelRef.current = channel;
      channel.addEventListener("open", () => {
        setState("listening");
        setStatus("Dona is listening.");
      });
      channel.addEventListener("message", (message) => {
        const event = JSON.parse(message.data);
        if (event.type === "response.audio.delta") {
          setState("speaking");
          setStatus("Dona is speaking.");
        }
        if (event.type === "response.audio.done") {
          setState("listening");
          setStatus("Dona is listening.");
        }
        if (event.type === "response.function_call_arguments.done") {
          handleToolCall(event).catch((error) => {
            setStatus(error instanceof Error ? error.message : "Tool call failed.");
            setState("error");
          });
        }
      });

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      const sdpResponse = await fetch("/api/realtime/call", {
        method: "POST",
        body: offer.sdp,
        headers: {
          "Content-Type": "application/sdp",
        },
      });

      if (!sdpResponse.ok) {
        const errorBody = await sdpResponse.json().catch(async () => ({
          error: await sdpResponse.text(),
        }));
        throw new Error(errorBody.error ?? "Could not connect Dona voice.");
      }
      await peer.setRemoteDescription({
        type: "answer",
        sdp: await sdpResponse.text(),
      });
    } catch (error) {
      stop();
      setState("error");
      setStatus(error instanceof Error ? error.message : "Voice setup failed.");
    }
  }, [handleToolCall, stop]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      start().catch(() => undefined);
    }, 0);

    return () => {
      window.clearTimeout(id);
      stop();
    };
  }, [start, stop]);

  const active = state === "listening" || state === "speaking";
  const scale = state === "speaking" ? "scale-[1.16]" : active ? "scale-100" : "scale-90";

  return (
    <main className="relative grid min-h-screen overflow-hidden px-5 py-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(239,63,69,0.28),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(255,255,255,0.08),transparent_30%)]" />
      <header className="relative z-10 flex items-center justify-between">
        <Link className="grid size-11 place-items-center rounded-full bg-white/10" href="/" aria-label="Back">
          <ArrowLeft className="size-5" />
        </Link>
        <div className="text-center">
          <p className="text-xs text-[#ff8d91]">Voice mode</p>
          <h1 className="text-xl font-semibold">Dona</h1>
        </div>
        <button
          onClick={stop}
          className="grid size-11 place-items-center rounded-full bg-white/10"
          aria-label="End voice"
        >
          <PhoneOff className="size-5" />
        </button>
      </header>

      <section className="relative z-10 flex flex-col items-center justify-center">
        <div className={`relative grid size-72 place-items-center transition duration-700 ${scale}`}>
          <div className="absolute inset-4 rounded-full bg-[#ef3f45]/20 blur-3xl" style={{ animation: "drift 7s ease-in-out infinite" }} />
          <div className="smoke-core absolute inset-8 rounded-full opacity-90" style={{ animation: "breathe 4s ease-in-out infinite" }} />
          <div className="absolute inset-16 rounded-full border border-white/20 bg-white/5 blur-[1px]" />
          <div className="relative grid size-20 place-items-center rounded-full border border-white/15 bg-black/30 backdrop-blur-xl">
            {active || state === "connecting" ? (
              <Mic className="size-8 text-white" />
            ) : (
              <MicOff className="size-8 text-stone-300" />
            )}
          </div>
        </div>
        <p className="mt-10 max-w-xs text-center text-sm text-stone-300">{status}</p>
      </section>

      <div className="relative z-10 pb-6" />
    </main>
  );
}
