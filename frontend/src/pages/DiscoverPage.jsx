import { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  BookOpen,
  Bot,
  User,
  ChevronDown,
  ExternalLink,
  RotateCcw,
  Cpu,
  Zap,
  Star,
} from "lucide-react";
import apiClient from "../services/apiClient";
import recommendationService from '../services/recommendationService'

// ─── Model definitions ─────────────────────────────────────────────────────
const MODELS = {
  fortread: {
    id: "fortread",
    name: "Fortread AI",
    subtitle: "Trained on 8K books · Hybrid ML",
    icon: <BookOpen className="w-4 h-4" />,
    color: "from-indigo-500 to-purple-600",
    badge: "bg-indigo-100 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
    description:
      "Our own recommendation engine — semantic search + ML ranking + Gemini explanations.",
    apiCall: async (query) => {
      const shelf = await recommendationService.mlDiscover(query, 8);
      console.log("ML shelf response:", JSON.stringify(shelf));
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
    icon: <Sparkles className="w-4 h-4" />,
    color: "from-blue-500 to-cyan-500",
    badge: "bg-blue-100 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
    description:
      "Google's Gemini model — deep language understanding, curated Google Books results.",
    apiCall: async (query) => {
      const data = await recommendationService.discover(query);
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

// ─── Prompt suggestions ─────────────────────────────────────────────────────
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

// ─── Typing dots animation ──────────────────────────────────────────────────
function TypingIndicator({ model }) {
  const m = MODELS[model];
  return (
    <div className="flex items-start gap-3">
      <div
        className={`w-8 h-8 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center shadow-md flex-shrink-0`}
      >
        <span className="text-white">{m.icon}</span>
      </div>
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
        <div className="flex items-center gap-1.5">
          <div
            className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
            style={{ animationDelay: "0ms" }}
          />
          <div
            className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
            style={{ animationDelay: "150ms" }}
          />
          <div
            className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
            style={{ animationDelay: "300ms" }}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Book card inside chat ──────────────────────────────────────────────────
function BookCard({ book, matchTag, navigate }) {
  const scorePercent =
    book.score !== null ? Math.round(book.score * 100) : null;

  return (
    <div
      onClick={() =>
        book.googleBooksId && navigate(`/books/${book.googleBooksId}`)
      }
      className={`group bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-200 ${
        book.googleBooksId ? "cursor-pointer" : ""
      }`}
    >
      <div className="h-0.5 bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400" />
      <div className="flex gap-3 p-4">
        {/* Cover */}
        <div className="flex-shrink-0 w-14 h-20 rounded-lg overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 shadow-sm">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-slate-300" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-0.5">
            <h4 className="font-semibold text-slate-800 text-sm leading-tight line-clamp-2 group-hover:text-indigo-700 transition-colors">
              {book.title}
            </h4>
            {scorePercent !== null && (
              <div className="flex-shrink-0 flex items-center gap-1 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
                <Star className="w-2.5 h-2.5 text-indigo-400 fill-indigo-400" />
                <span className="text-[10px] font-bold text-indigo-600">
                  {scorePercent}%
                </span>
              </div>
            )}
          </div>
          <p className="text-xs text-purple-500 font-medium mb-2">
            {book.authors}
          </p>

          {/* AI explanation */}
          {book.explanation && (
            <div className="flex items-start gap-1.5 bg-indigo-50/60 border border-indigo-100 rounded-lg px-2.5 py-1.5 mb-2">
              <Sparkles className="w-3 h-3 text-indigo-400 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] text-indigo-700 italic leading-relaxed">
                {book.explanation}
              </p>
            </div>
          )}

          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
            {book.description}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── AI message bubble with books ──────────────────────────────────────────
function AIMessage({ message, navigate }) {
  const m = MODELS[message.model];
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="flex items-start gap-3">
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center shadow-md flex-shrink-0 mt-0.5`}
      >
        <span className="text-white">{m.icon}</span>
      </div>

      <div className="flex-1 min-w-0">
        {/* Model label */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-semibold text-slate-500">{m.name}</span>
          <span
            className={`text-[10px] border px-2 py-0.5 rounded-full font-medium ${m.badge}`}
          >
            {m.subtitle}
          </span>
        </div>

        {/* Shelf header */}
        {message.shelf && (
          <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl rounded-tl-sm shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-800 text-base leading-tight">
                    {message.shelf.shelfTitle}
                  </h3>
                  {message.shelf.shelfSubtitle && (
                    <p className="text-sm text-slate-500 mt-0.5">
                      {message.shelf.shelfSubtitle}
                    </p>
                  )}
                </div>
                {message.shelf.matchTag && (
                  <span
                    className={`flex-shrink-0 text-[10px] border px-2.5 py-1 rounded-full font-semibold ${m.badge}`}
                  >
                    {message.shelf.matchTag}
                  </span>
                )}
              </div>
              {message.shelf.books?.length > 0 && (
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-3 flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      expanded ? "rotate-180" : ""
                    }`}
                  />
                  {expanded
                    ? "Collapse"
                    : `Show ${message.shelf.books.length} books`}
                </button>
              )}
            </div>

            {/* Book grid */}
            {expanded && message.shelf.books?.length > 0 && (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {message.shelf.books.map((book, i) => (
                  <BookCard
                    key={book.id || i}
                    book={book}
                    matchTag={message.shelf.matchTag}
                    navigate={navigate}
                  />
                ))}
              </div>
            )}

            {/* Empty state */}
            {message.shelf.books?.length === 0 && (
              <div className="px-5 py-8 text-center">
                <BookOpen className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                <p className="text-sm text-slate-400">
                  No books found for this query. Try rephrasing.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Error message */}
        {message.error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl rounded-tl-sm px-5 py-4">
            <p className="text-sm text-red-600">{message.error}</p>
          </div>
        )}

        {/* Plain text message (intro) */}
        {message.text && !message.shelf && !message.error && (
          <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
            <p className="text-sm text-slate-700 leading-relaxed">
              {message.text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── User message bubble ────────────────────────────────────────────────────
function UserMessage({ text }) {
  return (
    <div className="flex items-start gap-3 justify-end">
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white rounded-2xl rounded-tr-sm px-5 py-3.5 max-w-sm shadow-md">
        <p className="text-sm leading-relaxed">{text}</p>
      </div>
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center flex-shrink-0 mt-0.5">
        <User className="w-4 h-4 text-slate-500" />
      </div>
    </div>
  );
}

// ─── Model selector dropdown ────────────────────────────────────────────────
function ModelSelector({ activeModel, onChange }) {
  const [open, setOpen] = useState(false);
  const m = MODELS[activeModel];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 bg-white/80 backdrop-blur-sm border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-white transition-all shadow-sm"
      >
        <div
          className={`w-5 h-5 rounded-md bg-gradient-to-br ${m.color} flex items-center justify-center`}
        >
          <span className="text-white scale-75">{m.icon}</span>
        </div>
        <span className="hidden sm:block">{m.name}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute bottom-full mb-2 left-0 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Choose AI Model
            </p>
          </div>
          {Object.values(MODELS).map((model) => (
            <button
              key={model.id}
              onClick={() => {
                onChange(model.id);
                setOpen(false);
              }}
              className={`w-full flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors text-left ${
                activeModel === model.id ? "bg-indigo-50/60" : ""
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl bg-gradient-to-br ${model.color} flex items-center justify-center flex-shrink-0 mt-0.5`}
              >
                <span className="text-white">{model.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-slate-800">
                    {model.name}
                  </span>
                  {activeModel === model.id && (
                    <span className="text-[10px] bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full font-medium">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {model.subtitle}
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {model.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main DiscoverPage ──────────────────────────────────────────────────────
export default function DiscoverPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeModel, setActiveModel] = useState("gemini");
  const [hasStarted, setHasStarted] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Use react-router navigate if available, fallback to window.location
  const navigate = (path) => {
    window.location.href = path;
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (query) => {
    const text = (query ?? input).trim();
    if (!text || loading) return;

    setInput("");
    setHasStarted(true);

    // Add user message
    setMessages((prev) => [...prev, { type: "user", text }]);

    setLoading(true);

    try {
      const model = MODELS[activeModel];
      const shelf = await model.apiCall(text);

      setMessages((prev) => [
        ...prev,
        {
          type: "ai",
          model: activeModel,
          shelf,
        },
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          type: "ai",
          model: activeModel,
          error:
            "Something went wrong reaching the recommendation engine. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setHasStarted(false);
    setInput("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 flex flex-col relative">
      {/* Subtle background orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-16 left-8 w-80 h-80 bg-indigo-400/8 rounded-full blur-3xl" />
        <div className="absolute bottom-32 right-8 w-96 h-96 bg-purple-400/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 w-72 h-72 bg-pink-400/6 rounded-full blur-3xl" />
      </div>

      {/* ── Header bar ── */}
      <div className="sticky top-0 z-40 bg-white/70 backdrop-blur-md border-b border-slate-200/60 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-800 text-sm leading-none">
                Discover
              </h1>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5">
                AI Book Recommendations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasStarted && (
              <button
                onClick={clearChat}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 bg-white/60 border border-slate-200 px-3 py-1.5 rounded-lg hover:border-slate-300 transition-all"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">New chat</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Chat area ── */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        {/* Empty / welcome state */}
        {!hasStarted && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 flex items-center justify-center shadow-xl mb-6">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-3">
              What kind of book
              <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                {" "}are you in the mood for?
              </span>
            </h2>
            <p className="text-slate-500 text-base max-w-md mb-10 leading-relaxed">
              Describe a vibe, a feeling, a genre — or even a book you loved.
              Our AI will find your next read.
            </p>

            {/* Suggestion chips */}
            <div className="flex flex-wrap gap-2 justify-center max-w-xl">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="bg-white/80 backdrop-blur-sm border border-slate-200 text-slate-600 text-sm px-4 py-2 rounded-full hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 hover:scale-105 transition-all shadow-sm"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {hasStarted && (
          <div className="flex flex-col gap-6 pb-4">
            {messages.map((msg, i) =>
              msg.type === "user" ? (
                <UserMessage key={i} text={msg.text} />
              ) : (
                <AIMessage key={i} message={msg} navigate={navigate} />
              )
            )}

            {loading && <TypingIndicator model={activeModel} />}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* ── Input bar ── */}
      <div className="sticky bottom-0 z-40 bg-white/70 backdrop-blur-md border-t border-slate-200/60 px-4 py-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-3">
            {/* Model selector */}
            <ModelSelector activeModel={activeModel} onChange={setActiveModel} />

            {/* Input */}
            <div className="flex-1 flex items-end gap-2 bg-white/90 backdrop-blur-sm border-2 border-slate-200 rounded-2xl px-4 py-3 shadow-sm focus-within:border-indigo-400 focus-within:shadow-indigo-100/50 focus-within:shadow-lg transition-all">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  // Auto-resize
                  e.target.style.height = "auto";
                  e.target.style.height =
                    Math.min(e.target.scrollHeight, 120) + "px";
                }}
                onKeyDown={handleKeyDown}
                placeholder="Describe the book you're looking for..."
                rows={1}
                className="flex-1 bg-transparent outline-none resize-none text-gray-900 placeholder:text-gray-400 text-sm leading-relaxed max-h-32"
                style={{ height: "24px" }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
                className="flex-shrink-0 w-9 h-9 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white rounded-xl flex items-center justify-center hover:shadow-lg hover:scale-105 transition-all disabled:opacity-40 disabled:scale-100 disabled:shadow-none"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active model indicator */}
          <div className="flex items-center justify-center gap-1.5 mt-2.5">
            <div
              className={`w-1.5 h-1.5 rounded-full ${MODELS[activeModel].dot}`}
            />
            <p className="text-[11px] text-slate-400">
              Using{" "}
              <span className="font-medium text-slate-500">
                {MODELS[activeModel].name}
              </span>{" "}
              · {MODELS[activeModel].subtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}