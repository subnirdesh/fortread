import { useState, useRef, useEffect } from "react";
import {
  Send, Sparkles, BookOpen, User, ChevronDown,
  RotateCcw, Feather, Loader2
} from "lucide-react";
import recommendationService from "../services/recommendationService";
import Header from "@/components/layout/Header";

/* ═══════════════════════════════════════════════════════
   fortread — DiscoverPage
   Pure AI chat — no shelves, no sidebar.
   Two models: Fortread AI (Flask ML) and Gemini.
════════════════════════════════════════════════════════ */

const MODELS = {
  fortread: {
    id: "fortread",
    name: "Fortread AI",
    subtitle: "Trained on 8K books · Hybrid ML",
    icon: <BookOpen className="w-3.5 h-3.5" />,
    accent: "#c49a3c",
    badge: "bg-[#c49a3c]/10 text-[#9a7320] border-[#c49a3c]/20",
    description: "Our own recommendation engine — semantic search + ML ranking + Gemini explanations.",
    apiCall: async (query) => {
      const shelf = await recommendationService.mlDiscover(query, 8);
      return {
        shelfTitle:    shelf?.shelfTitle    || `Picks for: "${query}"`,
        shelfSubtitle: shelf?.shelfSubtitle || "Ranked by Fortread's hybrid ML model",
        matchTag:      shelf?.matchTag      || "ML Match",
        books: (shelf?.books || []).map((b) => ({
          id:            Math.random().toString(36).slice(2),
          title:         b.title,
          authors:       b.authors,
          description:   b.description,
          coverUrl:      null,
          score:         b.score,
          explanation:   b.explanation || null,
          googleBooksId: null,
        })),
      };
    },
  },
  gemini: {
    id: "gemini",
    name: "Gemini",
    subtitle: "Google · Gemini 2.5 Flash",
    icon: <Sparkles className="w-3.5 h-3.5" />,
    accent: "#c0614a",
    badge: "bg-[#c0614a]/10 text-[#c0614a] border-[#c0614a]/20",
    description: "Google's Gemini model — deep language understanding, curated Google Books results.",
    apiCall: async (query) => {
      const data  = await recommendationService.discover(query);
      const shelf = data?.aiShelf || {};
      return {
        shelfTitle:    shelf.title    || `Books for: "${query}"`,
        shelfSubtitle: shelf.subtitle || "Curated by Gemini",
        matchTag:      shelf.matchTag || "Gemini Pick",
        books: (shelf.books || []).map((b) => ({
          id:            b.googleBooksId || Math.random().toString(36).slice(2),
          title:         b.title,
          authors:       Array.isArray(b.authors) ? b.authors.join(", ") : b.authors,
          description:   b.description,
          coverUrl:      b.coverUrl || b.thumbnail || null,
          score:         null,
          explanation:   null,
          googleBooksId: b.googleBooksId || null,
        })),
      };
    },
  },
};

const SUGGESTIONS = [
  "A dark psychological thriller I can't put down",
  "Something like Harry Potter but for adults",
  "Quiet literary fiction set in Japan",
  "Mind-bending sci-fi about consciousness",
  "A feel-good romance for a rainy afternoon",
  "Philosophy books that actually make sense",
  "Epic fantasy with complex political intrigue",
  "Short stories about grief and healing",
];

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-start gap-5 py-2">
      <div className="w-10 h-10 bg-[#1a1612] flex items-center justify-center text-white flex-shrink-0 shadow-sm">
        <Feather size={16} className="animate-pulse" />
      </div>
      <div className="bg-[#ede6d6] border border-[#1a1612]/10 px-6 py-4 mt-1">
        <div className="flex gap-2 items-center">
          {[0, 150, 300].map((delay) => (
            <div
              key={delay}
              className="w-2 h-2 rounded-full bg-[#c0614a]/60 animate-bounce"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Prose book entry ─────────────────────────────────────────────────────────

function ProseBookEntry({ book, index }) {
  const score = book.score !== null ? Math.round(book.score * 100) : null;

  return (
    <div
      onClick={() => book.googleBooksId && (window.location.href = `/books/${book.googleBooksId}`)}
      className={`group flex gap-7 py-8 border-b border-[#1a1612]/06 last:border-0 ${
        book.googleBooksId ? "cursor-pointer" : ""
      }`}
    >
      {/* Book cover */}
      <div className="flex-shrink-0 w-[60px] h-[88px] bg-[#ede6d6] border-l-[3px] border-[#1a1612] shadow-sm overflow-hidden group-hover:border-[#c0614a] transition-colors duration-200 mt-1">
        {book.coverUrl ? (
          <img src={book.coverUrl} className="w-full h-full object-cover" alt="" />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-20">
            <BookOpen size={18} />
          </div>
        )}
      </div>

      {/* Prose content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#c0614a]/50">
            #{index + 1}
          </span>
          {score && (
            <span className="text-[10px] font-bold text-[#c0614a] bg-[#c0614a]/05 px-2 py-0.5 border border-[#c0614a]/15">
              {score}% match
            </span>
          )}
        </div>
        <h4 className="font-serif text-[20px] font-bold text-[#1a1612] leading-snug mb-1 group-hover:text-[#c0614a] transition-colors duration-200">
          {book.title}
        </h4>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7a6e62] mb-4">
          by {book.authors}
        </p>
        <p className="font-serif text-[15px] text-[#3d352d] leading-[1.85]">
          {book.description}
        </p>
        {book.explanation && (
          <div className="border-l-2 border-[#c0614a]/25 pl-4 mt-4">
            <p className="font-serif italic text-[14px] text-[#7a6e62] leading-relaxed">
              {book.explanation}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── AI response message ──────────────────────────────────────────────────────

function AIMessage({ message }) {
  const m = MODELS[message.model];
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="flex items-start gap-5 py-4">
      <div className="w-10 h-10 bg-[#1a1612] flex items-center justify-center text-white flex-shrink-0 mt-1 shadow-sm">
        {m.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-4 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62]">
          <span>{m.name}</span>
          <span className={`px-2.5 py-0.5 border rounded-full ${m.badge}`}>{m.subtitle}</span>
        </div>

        {message.shelf && (
          <div className="bg-white border border-[#1a1612]/10 overflow-hidden relative">
            <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#c0614a]" />

            <div className="pl-7 pr-7 pt-7 pb-6 bg-[#faf8f5] border-b border-[#1a1612]/06">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-[24px] font-bold text-[#1a1612] leading-snug mb-1">
                    {message.shelf.shelfTitle}
                  </h3>
                  <p className="font-serif italic text-[14px] text-[#7a6e62]">
                    {message.shelf.shelfSubtitle}
                  </p>
                </div>
                {message.shelf.matchTag && (
                  <span className="text-[9px] font-bold uppercase tracking-widest text-[#c0614a] px-3 py-1 bg-white border border-[#c0614a]/20 flex-shrink-0 mt-1">
                    {message.shelf.matchTag}
                  </span>
                )}
              </div>

              {message.shelf.books?.length > 0 && (
                <p className="font-serif text-[14px] text-[#3d352d] leading-[1.8] mt-5">
                  I found {message.shelf.books.length} books that match what you're looking for.
                  Each one is described in full below — read through at your own pace and see what speaks to you.
                </p>
              )}

              {message.shelf.books?.length > 0 && (
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] hover:text-[#1a1612] transition-colors"
                >
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                  />
                  {expanded ? "Collapse" : `Show ${message.shelf.books.length} Books`}
                </button>
              )}
            </div>

            {expanded && message.shelf.books?.length > 0 && (
              <div className="px-7">
                {message.shelf.books.map((book, i) => (
                  <ProseBookEntry key={book.id || i} book={book} index={i} />
                ))}
              </div>
            )}
          </div>
        )}

        {message.error && (
          <div className="p-5 border border-red-200 bg-red-50 text-red-700 font-serif italic text-sm">
            "{message.error}"
          </div>
        )}
      </div>
    </div>
  );
}

// ─── User message ─────────────────────────────────────────────────────────────

function UserMessage({ text }) {
  return (
    <div className="flex items-start gap-5 justify-end py-4">
      <div className="bg-[#1a1612] text-[#f5f0e8] px-8 py-5 max-w-xl shadow-md">
        <p className="font-serif text-[16px] leading-relaxed italic">"{text}"</p>
      </div>
      <div className="w-10 h-10 bg-[#ede6d6] border border-[#1a1612]/10 flex items-center justify-center flex-shrink-0 mt-1">
        <User size={16} className="text-[#7a6e62]" />
      </div>
    </div>
  );
}

// ─── Model selector ───────────────────────────────────────────────────────────

function ModelSelector({ activeModel, onChange }) {
  const [open, setOpen] = useState(false);
  const m = MODELS[activeModel];

  return (
    <div className="relative flex-shrink-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="h-12 px-4 bg-[#ede6d6] flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#1a1612] hover:bg-[#e0d6c2] transition-colors"
      >
        {m.icon}
        <span className="hidden md:block">{m.name}</span>
        <ChevronDown size={11} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full mb-3 left-0 w-72 bg-white border border-[#1a1612]/10 shadow-xl z-50 overflow-hidden">
            <div className="px-4 py-2.5 bg-[#faf8f5] border-b border-[#1a1612]/05 text-[9px] font-bold uppercase tracking-widest text-[#7a6e62]">
              Switch Search Engine
            </div>
            {Object.values(MODELS).map((model) => (
              <button
                key={model.id}
                onClick={() => { onChange(model.id); setOpen(false); }}
                className={`w-full p-4 text-left flex items-start gap-3 hover:bg-[#f5f0e8] transition-colors ${
                  activeModel === model.id ? "bg-[#ede6d6]/40" : ""
                }`}
              >
                <div className="mt-0.5">{model.icon}</div>
                <div>
                  <p className="text-xs font-bold text-[#1a1612]">{model.name}</p>
                  <p className="text-[10px] text-[#7a6e62] leading-snug mt-1">{model.description}</p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
  const [messages,    setMessages]    = useState([]);
  const [input,       setInput]       = useState("");
  const [loading,     setLoading]     = useState(false);
  const [activeModel, setActiveModel] = useState("gemini");
  const [hasStarted,  setHasStarted]  = useState(false);

  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (query) => {
    const text = (query || input).trim();
    if (!text || loading) return;
    setInput("");
    setHasStarted(true);
    setMessages((prev) => [...prev, { type: "user", text }]);
    setLoading(true);
    try {
      const shelf = await MODELS[activeModel].apiCall(text);
      setMessages((prev) => [...prev, { type: "ai", model: activeModel, shelf }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { type: "ai", model: activeModel, error: "The archivist was unable to retrieve those records." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setHasStarted(false);
    setInput("");
  };

  return (
    <div className="h-screen bg-[#f5f0e8] flex flex-col font-sans text-[#1a1612] overflow-hidden selection:bg-[#c0614a] selection:text-white">
      <Header variant="solid" />

      {/* Toolbar */}
      <div className="mt-16 h-10 border-b border-[#1a1612]/10 bg-white/60 backdrop-blur-md flex items-center px-8 justify-between flex-shrink-0 z-20">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7a6e62]">
          Discover
        </span>
        {hasStarted && (
          <button
            onClick={clearChat}
            className="text-[10px] font-bold uppercase tracking-widest text-[#c0614a] flex items-center gap-2 hover:opacity-70 transition-opacity"
          >
            <RotateCcw size={11} /> New Search
          </button>
        )}
      </div>

      {/* Chat */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Scrollable messages */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-6 md:px-10 py-10 space-y-2">

            {/* Welcome */}
            {!hasStarted && (
              <div className="py-24 text-center animate-in fade-in duration-700">
                <h2 className="font-serif text-5xl md:text-6xl font-bold mb-4 text-[#1a1612]">
                  What are you{" "}
                  <em className="text-[#c0614a] font-normal">seeking?</em>
                </h2>
                <p className="font-serif italic text-[#7a6e62] text-[16px] mb-12 leading-relaxed">
                  Describe a mood, a feeling, a genre — or just a vibe.<br />
                  The archivist will find the right shelf for you.
                </p>
                <div className="flex flex-wrap gap-2.5 justify-center max-w-2xl mx-auto">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => sendMessage(s)}
                      className="text-[10px] font-bold uppercase tracking-widest border border-[#1a1612]/12 px-5 py-3 hover:bg-[#1a1612] hover:text-white hover:border-[#1a1612] transition-all bg-white/80 text-[#3d352d]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation */}
            {messages.map((m, i) =>
              m.type === "user"
                ? <UserMessage key={i} text={m.text} />
                : <AIMessage key={i} message={m} />
            )}
            {loading && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input bar */}
        <div className="px-6 md:px-10 pb-8 pt-3 bg-gradient-to-t from-[#f5f0e8] via-[#f5f0e8]/90 to-transparent flex-shrink-0">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end gap-2 bg-white border border-[#1a1612]/10 p-2 shadow-[0_4px_28px_rgba(26,22,18,0.08)] focus-within:border-[#c0614a]/35 transition-colors">
              <ModelSelector activeModel={activeModel} onChange={setActiveModel} />
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px";
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
                }}
                placeholder="Tell the archivist what you're looking for…"
                className="flex-1 bg-transparent border-none focus:ring-0 font-serif text-[15px] py-3.5 px-2 resize-none max-h-36 text-[#1a1612] placeholder:text-[#b0a89e] placeholder:italic leading-relaxed"
                rows={1}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="h-12 w-12 bg-[#1a1612] text-white flex items-center justify-center hover:bg-[#c0614a] transition-colors disabled:opacity-20 shadow-sm flex-shrink-0"
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              </button>
            </div>
            <p className="text-center text-[10px] font-bold uppercase tracking-[0.2em] text-[#7a6e62] mt-3 opacity-40">
              Linked to {MODELS[activeModel].name} · Fortread Archive
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}