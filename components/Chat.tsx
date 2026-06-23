"use client";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Msg = { role: "user" | "assistant"; content: string };
type Lang = "en" | "hi" | "mr";
type Theme = "dark" | "light";

const T = {
  en: {
    title: "Supreme AI",
    sub: "Supreme Facility Management • L. V. Shinde Group",
    ph: "Ask about our services, leadership, careers…",
    send: "Send", clear: "New chat", copy: "Copy", copied: "Copied!", stop: "Stop",
    greet: "Namaste! I'm Supreme AI",
    greet2: "Your expert on everything Supreme Facility Management — services, leadership, careers and more.",
    chips: ["40+ Years", "15,000+ Experts", "175+ Clients"],
    suggest: [
      ["🏢", "What services does Supreme Facility Management offer?"],
      ["🚌", "Tell me about employee transportation services"],
      ["👔", "Who leads the L. V. Shinde Group?"],
      ["📞", "How do I contact Supreme for a quote?"]
    ],
    you: "You", ai: "Supreme AI", hint: "Enter to send • Shift+Enter for new line",
    foot: "© L. V. Shinde Group — Supreme Facility Management Ltd."
  },
  hi: {
    title: "सुप्रीम AI",
    sub: "सुप्रीम फैसिलिटी मैनेजमेंट • एल. वी. शिंदे ग्रुप",
    ph: "सेवाओं, नेतृत्व, करियर के बारे में पूछें…",
    send: "भेजें", clear: "नई चैट", copy: "कॉपी", copied: "कॉपी हुआ!", stop: "रोकें",
    greet: "नमस्ते! मैं सुप्रीम AI हूँ",
    greet2: "सुप्रीम फैसिलिटी मैनेजमेंट की सेवाओं, नेतृत्व और करियर का विशेषज्ञ।",
    chips: ["40+ वर्ष", "15,000+ विशेषज्ञ", "175+ ग्राहक"],
    suggest: [
      ["🏢", "सुप्रीम फैसिलिटी मैनेजमेंट कौन सी सेवाएं देता है?"],
      ["🚌", "कर्मचारी परिवहन सेवाओं के बारे में बताएं"],
      ["👔", "एल. वी. शिंदे ग्रुप का नेतृत्व कौन करता है?"],
      ["📞", "कोटेशन के लिए संपर्क कैसे करें?"]
    ],
    you: "आप", ai: "सुप्रीम AI", hint: "भेजने के लिए Enter • नई पंक्ति के लिए Shift+Enter",
    foot: "© एल. वी. शिंदे ग्रुप — सुप्रीम फैसिलिटी मैनेजमेंट लि."
  },
  mr: {
    title: "सुप्रीम AI",
    sub: "सुप्रीम फॅसिलिटी मॅनेजमेंट • एल. व्ही. शिंदे ग्रुप",
    ph: "सेवा, नेतृत्व, करिअरबद्दल विचारा…",
    send: "पाठवा", clear: "नवीन चॅट", copy: "कॉपी", copied: "कॉपी झाले!", stop: "थांबवा",
    greet: "नमस्कार! मी सुप्रीम AI",
    greet2: "सुप्रीम फॅसिलिटी मॅनेजमेंटच्या सेवा, नेतृत्व आणि करिअरचा तज्ञ.",
    chips: ["40+ वर्षे", "15,000+ तज्ञ", "175+ ग्राहक"],
    suggest: [
      ["🏢", "सुप्रीम फॅसिलिटी मॅनेजमेंट कोणत्या सेवा देते?"],
      ["🚌", "कर्मचारी वाहतूक सेवांबद्दल सांगा"],
      ["👔", "एल. व्ही. शिंदे ग्रुपचे नेतृत्व कोण करते?"],
      ["📞", "कोटेशनसाठी संपर्क कसा करावा?"]
    ],
    you: "तुम्ही", ai: "सुप्रीम AI", hint: "पाठवण्यासाठी Enter • नवीन ओळीसाठी Shift+Enter",
    foot: "© एल. व्ही. शिंदे ग्रुप — सुप्रीम फॅसिलिटी मॅनेजमेंट लि."
  }
};

function CopyBtn({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="copy-btn"
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        });
      }}>
      {ok ? `✓ ${done}` : label}
    </button>
  );
}

export default function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("dark");
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const t = T[lang];

  useEffect(() => {
    const sl = localStorage.getItem("ss_lang");
    const st = localStorage.getItem("ss_theme");
    if (sl === "en" || sl === "hi" || sl === "mr") setLang(sl);
    if (st === "dark" || st === "light") setTheme(st);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.lang = lang;
    localStorage.setItem("ss_theme", theme);
    localStorage.setItem("ss_lang", lang);
  }, [theme, lang]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, loading]);

  useEffect(() => {
    if (!taRef.current) return;
    taRef.current.style.height = "auto";
    taRef.current.style.height = Math.min(taRef.current.scrollHeight, 160) + "px";
  }, [input]);

  function stop() {
    abortRef.current?.abort();
  }

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const next: Msg[] = [...msgs, { role: "user", content }];
    setMsgs(next); setInput(""); setLoading(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-30), lang }),
        signal: ctrl.signal
      });
      if (!r.ok || !r.body) throw new Error(await r.text());
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      setMsgs(m => [...m, { role: "assistant", content: "" }]);
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs(m => { const c = [...m]; c[c.length - 1] = { role: "assistant", content: acc }; return c; });
      }
    } catch (e: any) {
      if (e?.name !== "AbortError")
        setMsgs(m => [...m, { role: "assistant", content: `⚠️ ${e?.message || "Error"}` }]);
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  return (
    <div className="flex flex-col h-dvh w-full relative">
      <div className="aurora" aria-hidden="true" />

      <header className="glass-strong border-b border-[var(--border)] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 z-10">
        <button onClick={() => { stop(); setMsgs([]); }} className="flex items-center gap-3 min-w-0 hover:opacity-90 transition-opacity" aria-label="New chat">
          <div className="relative shrink-0">
            <img src="/logo.png" alt="" className="h-10 w-10 sm:h-11 sm:w-11 object-contain logo-glow" />
            <span className="status-dot" />
          </div>
          <div className="min-w-0 text-left">
            <h1 className="text-base sm:text-lg font-extrabold text-gradient leading-tight truncate tracking-tight">{t.title}</h1>
            <p className="text-[10px] sm:text-[11px] opacity-60 truncate">{t.sub}</p>
          </div>
        </button>
        <div className="flex items-center gap-2">
          <div className="seg" role="tablist" aria-label="Language">
            {(["en", "hi", "mr"] as Lang[]).map(l => (
              <button key={l} role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={`seg-btn ${lang === l ? "seg-active" : ""}`}>{l.toUpperCase()}</button>
            ))}
          </div>
          <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="icon-btn" aria-label="Toggle theme" title="Toggle theme">
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          {msgs.length > 0 && (
            <button onClick={() => { stop(); setMsgs([]); }} className="icon-btn hidden sm:inline-flex" title={t.clear} aria-label={t.clear}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          )}
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-3 sm:px-6 py-6 z-[1]">
        <div className="max-w-3xl mx-auto space-y-5">
          {msgs.length === 0 && (
            <div className="text-center pt-6 sm:pt-14 animate-fade-in">
              <div className="hero-ring mx-auto mb-6">
                <img src="/logo.png" alt="" className="h-20 w-20 sm:h-28 sm:w-28 object-contain" />
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-gradient mb-2 tracking-tight">{t.greet}</h2>
              <p className="text-sm sm:text-base opacity-65 mb-5 max-w-md mx-auto">{t.greet2}</p>
              <div className="flex flex-wrap justify-center gap-2 mb-8">
                {t.chips.map((c, i) => <span key={i} className="stat-chip" style={{ animationDelay: `${i * 120}ms` }}>{c}</span>)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
                {t.suggest.map(([icon, s], i) => (
                  <button key={i} onClick={() => send(s)} className="suggest-card text-left flex items-center gap-3" style={{ animationDelay: `${i * 90}ms` }}>
                    <span className="suggest-icon">{icon}</span>
                    <span className="text-[13px] sm:text-sm leading-snug">{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {msgs.map((m, i) => (
            <div key={i} className={`flex gap-3 animate-slide-up ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <div className="shrink-0 h-9 w-9 rounded-full overflow-hidden ring-2 ring-[var(--accent)]/40 self-start mt-6">
                  <img src="/logo.png" alt="" className="h-full w-full object-cover bg-black/40" />
                </div>
              )}
              <div className={`max-w-[88%] sm:max-w-[78%] ${m.role === "user" ? "" : "min-w-0"}`}>
                <div className={`text-[10px] uppercase tracking-wider opacity-50 mb-1 font-semibold ${m.role === "user" ? "text-right" : ""}`}>
                  {m.role === "user" ? t.you : t.ai}
                </div>
                <div className={`rounded-2xl px-4 py-3 ${m.role === "user" ? "bubble-user text-white rounded-br-md" : "bubble-ai rounded-bl-md"}`}>
                  <div className="prose-chat text-sm sm:text-[15px] leading-relaxed">
                    {m.role === "assistant"
                      ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || "…"}</ReactMarkdown>
                      : <p style={{ whiteSpace: "pre-wrap" }}>{m.content}</p>}
                  </div>
                </div>
                {m.role === "assistant" && m.content && !(loading && i === msgs.length - 1) && (
                  <div className="mt-1.5"><CopyBtn text={m.content} label={t.copy} done={t.copied} /></div>
                )}
              </div>
            </div>
          ))}

          {loading && msgs[msgs.length - 1]?.role === "user" && (
            <div className="flex gap-3 animate-fade-in">
              <div className="shrink-0 h-9 w-9 rounded-full overflow-hidden ring-2 ring-[var(--accent)]/40">
                <img src="/logo.png" alt="" className="h-full w-full object-cover bg-black/40" />
              </div>
              <div className="bubble-ai rounded-2xl rounded-bl-md px-5 py-4">
                <span className="typing-dot"></span><span className="typing-dot mx-1"></span><span className="typing-dot"></span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-3 sm:px-6 pb-3 sm:pb-5 pt-2 z-[1]">
        <div className="max-w-3xl mx-auto">
          <div className="gradient-border">
            <div className="glass-strong rounded-[15px] flex items-end gap-2 p-2">
              <textarea
                ref={taRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                placeholder={t.ph}
                rows={1}
                aria-label={t.ph}
                className="flex-1 bg-transparent outline-none resize-none px-3 py-2.5 text-sm sm:text-base placeholder:opacity-40 max-h-40"
              />
              {loading ? (
                <button onClick={stop} className="send-btn rounded-xl h-11 w-11 shrink-0 flex items-center justify-center text-white" aria-label={t.stop} title={t.stop}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
                </button>
              ) : (
                <button onClick={() => send()} disabled={!input.trim()} className="send-btn rounded-xl h-11 w-11 shrink-0 flex items-center justify-center text-white" aria-label={t.send} title={t.send}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between mt-2 px-1">
            <p className="text-[10px] opacity-35 hidden sm:block">{t.hint}</p>
            <p className="text-[10px] opacity-40 mx-auto sm:mx-0">{t.foot}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
