"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, X } from "lucide-react";

type FlightCard = {
  id: number;
  flightNumber: string;
  from: string;
  to: string;
  fromCity: string;
  toCity: string;
  departure: string;
  arrival: string;
  duration: string;
  price: string;
  brand: string;
};

type Message = {
  role: "user" | "assistant";
  text: string;
  flights?: FlightCard[];
  actions?: { label: string; href: string }[];
};

const SUGGESTIONS = [
  "Flights from Cairo to Jeddah tomorrow for 2",
  "Status of HRDEMO",
  "What is the baggage allowance?",
  "رحلات من القاهرة لدبي بكرة",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Hi, I am the Horus Air assistant. Ask me for flights, a booking status, baggage rules or check-in. I answer in English or Arabic.",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<string>("");

  useEffect(() => {
    if (!sessionRef.current) {
      const stored = window.sessionStorage.getItem("horus_chat_session");
      const id = stored ?? Math.random().toString(36).slice(2, 10);
      window.sessionStorage.setItem("horus_chat_session", id);
      sessionRef.current = id;
    }
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, sessionId: sessionRef.current || "anon" }),
      });
      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.text ?? "Something went wrong. Try again.", flights: data.flights, actions: data.actions },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "I could not reach the server. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-to-b from-goldsoft to-gold px-4 py-3 text-sm font-semibold text-ink shadow-glow"
        aria-label="Open the Horus Air assistant"
      >
        {open ? <X size={18} /> : <Bot size={18} />}
        <span className="hidden sm:inline">{open ? "Close" : "Ask Horus"}</span>
      </button>

      {open && (
        <div className="fixed bottom-20 right-4 z-50 flex h-[min(560px,80vh)] w-[min(390px,92vw)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-night/95 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold/15 text-gold"><Sparkles size={16} /></span>
            <div>
              <p className="text-sm font-semibold">Horus Assistant</p>
              <p className="text-[11px] text-sand/40">Live schedules · English & العربية</p>
            </div>
          </div>

          <div ref={scrollRef} className="thin-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
            {messages.map((message, index) => (
              <div key={index} className={message.role === "user" ? "flex justify-end" : ""}>
                <div
                  className={
                    message.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-gold/20 px-3 py-2 text-sand"
                      : "max-w-[92%] rounded-2xl rounded-bl-sm border border-white/10 bg-white/5 px-3 py-2 text-sand/90"
                  }
                >
                  <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
                  {message.flights && message.flights.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {message.flights.map((flight) => (
                        <Link
                          key={flight.id}
                          href={`/book/${flight.id}`}
                          className="block rounded-xl border border-white/10 bg-ink/60 p-2.5 transition hover:border-gold/40"
                        >
                          <div className="flex items-center justify-between text-xs text-sand/50">
                            <span>{flight.flightNumber} · {flight.brand}</span>
                            <span className="text-goldsoft">{flight.price}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-sm">
                            <span className="font-semibold">{flight.departure}</span>
                            <span className="text-sand/40">{flight.from}</span>
                            <span className="text-sand/25">→</span>
                            <span className="font-semibold">{flight.arrival}</span>
                            <span className="text-sand/40">{flight.to}</span>
                          </div>
                          <p className="text-[11px] text-sand/40">{flight.duration} · {flight.fromCity} to {flight.toCity}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                  {message.actions && message.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {message.actions.map((action) => (
                        <Link
                          key={action.href}
                          href={action.href}
                          className="rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1 text-[11px] font-medium text-goldsoft"
                        >
                          {action.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="text-xs text-sand/40">Checking the schedule…</p>}
          </div>

          <div className="border-t border-white/10 px-3 py-2">
            <div className="mb-2 flex gap-1.5 overflow-x-auto thin-scroll pb-1">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => send(suggestion)}
                  className="whitespace-nowrap rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-sand/60 transition hover:border-gold/40 hover:text-goldsoft"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about flights, bookings, baggage…"
                className="input !py-2.5 text-sm"
              />
              <button type="submit" disabled={busy} className="btn-gold !px-3 !py-2.5">
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
