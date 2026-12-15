"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL, api, getToken } from "@/lib/api";
import SmallButton from "./ui/SmallButton";
import Notice from "./ui/Notice";

// Group chat. Loads history over REST, then listens on a Socket.IO connection.
// When `open` is false the history is shown read-only.
export default function Chat({ groupId, open, myUserId, onClosed }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const [live, setLive] = useState(open);
  const socketRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let socket;

    async function start() {
      const history = await api(`/groups/${groupId}/messages`);
      if (cancelled) return;
      setMessages(history.messages);
      setLive(history.open);
      if (!history.open) return;

      socket = io(SOCKET_URL, { auth: { token: await getToken() } });
      socketRef.current = socket;
      socket.on("connect", () => {
        socket.emit("join", { groupId }, (res) => res?.error && setError(res.error));
      });
      socket.on("message", (m) => setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m])));
      socket.on("chat:closed", () => {
        setLive(false);
        onClosed?.();
      });
      socket.on("connect_error", () => setError("Chat connection problem. Retrying…"));
    }

    start().catch((err) => setError(err.message));
    return () => {
      cancelled = true;
      socket?.close();
    };
  }, [groupId, onClosed]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setError(null);
    socketRef.current?.emit("message", { groupId, text: body }, (res) => {
      if (res?.error) setError(res.error);
      else setText("");
    });
  }

  return (
    <div className="border-4 border-ink bg-paper">
      <div className="bg-ink text-paper font-accent uppercase tracking-[0.08em] text-sm px-3.5 py-2.5 flex justify-between">
        <span>ride chat</span>
        <span className="font-mono text-[11px] normal-case">{live ? "live" : "closed"}</span>
      </div>
      <div className="h-[280px] overflow-y-auto p-3 flex flex-col gap-2">
        {messages.length === 0 && (
          <p className="font-mono text-xs uppercase text-center py-6">no messages yet. say hi.</p>
        )}
        {messages.map((m) => {
          const mine = m.senderId === myUserId;
          return (
            <div
              key={m.id}
              className={`max-w-[85%] border-[3px] border-ink px-3 py-2 ${mine ? "self-end bg-yellow" : "self-start bg-paper"} ${m.kind === "sos" ? "bg-pink" : ""}`}
            >
              {!mine && <div className="font-mono text-[10px] uppercase font-bold">{m.senderName}</div>}
              <div className="font-bold text-sm break-words whitespace-pre-wrap">{m.text}</div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="border-t-4 border-ink p-3 flex flex-col gap-2">
        {live ? (
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder="Message your group (no phone numbers)"
              className="flex-1 min-w-0 border-[3px] border-ink bg-paper px-3 py-2 font-bold text-sm outline-none"
            />
            <SmallButton type="submit" color="pink">
              Send
            </SmallButton>
          </div>
        ) : (
          <p className="font-mono text-xs uppercase">this chat is closed. the ride is over.</p>
        )}
        <Notice>{error}</Notice>
      </form>
    </div>
  );
}
