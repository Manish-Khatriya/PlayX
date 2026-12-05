import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Sparkles,
  ShoppingCart,
  Star,
  RotateCcw,
  MessageCircle,
} from 'lucide-react';
import api from '../services/api';
import { formatINR } from '../utils/formatters';
import { useCart } from '../context/CartContext';

const INITIAL_SUGGESTIONS = [
  'Active festival offers?',
  'Any promo code?',
  'Best headsets under ₹15,000',
  'Track my order',
];

const WELCOME_MSG = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hey gamer! 🎮 Main PlayX AI Assistant hun. Live festival offers, promo codes (jaise PLAYXNEW20), budget gaming gear, ya order tracking — kuch bhi pucho!',
  products: [],
  suggestions: INITIAL_SUGGESTIONS,
  poweredBy: 'PlayX AI',
};

export default function PlayXChatbot() {
  const [open, setOpen] = useState(false);
  const [showNudge, setShowNudge] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const { addToCart } = useCart();

  // Brief 4-second attention nudge when user opens the site
  useEffect(() => {
    const showTimer = setTimeout(() => setShowNudge(true), 900);
    const hideTimer = setTimeout(() => setShowNudge(false), 5200);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    if (open) setShowNudge(false);
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/chat', {
        message: text,
        history: nextHistory,
      });
      const data = res.data || {};
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Sorry, kuch issue aaya. Dobara try karo!',
          products: data.products || [],
          suggestions: data.suggestions || [],
          poweredBy: data.poweredBy || 'PlayX AI',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Network issue lag raha hai. Thodi der baad dobara try karo ya support@playxstore.in par contact karo.',
          products: [],
          suggestions: INITIAL_SUGGESTIONS,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleReset = () => {
    setMessages([WELCOME_MSG]);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
      {/* Chat Window */}
      {open && (
        <div className="mb-3 flex h-[520px] max-h-[78vh] w-[calc(100vw-2rem)] sm:w-[395px] flex-col overflow-hidden rounded-[26px] border border-[#E2D6F6] bg-white shadow-[0_24px_60px_rgba(24,7,62,0.28)]">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#6D28D9] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <Bot className="h-5 w-5 text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#2D1268]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-display text-sm font-bold leading-tight">PlayX AI</h3>
                  <Sparkles className="h-3.5 w-3.5 text-[#C084FC]" />
                </div>
                <p className="text-[11px] text-white/75">Gaming Gear &amp; Order Assistant</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Reset chat"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-[#FAF7FF] px-4 py-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm ${
                      isUser
                        ? 'rounded-br-md bg-[#6D28D9] text-white'
                        : 'rounded-bl-md border border-[#EAE2F8] bg-white text-[#12101A]'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                    {!isUser && msg.poweredBy && (
                      <p className="mt-1.5 text-[10px] font-semibold text-[#8B7FA0]">
                        {msg.poweredBy}
                      </p>
                    )}
                  </div>

                  {/* Live Recommended Product Cards inside Chat */}
                  {!isUser && msg.products && msg.products.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      {msg.products.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-2.5 rounded-2xl border border-[#EAE2F8] bg-white p-2 shadow-sm transition hover:border-[#6D1CE8]/50"
                        >
                          <Link
                            to={`/product/${p.id}`}
                            onClick={() => setOpen(false)}
                            className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4EEF6] p-1"
                          >
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-full w-full object-contain mix-blend-multiply"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/product/${p.id}`}
                              onClick={() => setOpen(false)}
                              className="block truncate font-display text-xs font-bold text-[#0D0A13] hover:text-[#6D1CE8]"
                            >
                              {p.name}
                            </Link>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                              <span className="font-extrabold text-[#6D1CE8]">
                                {formatINR(p.price)}
                              </span>
                              {p.originalPrice && Number(p.originalPrice) > Number(p.price) && (
                                <span className="text-[10px] text-[#9A8FA8] line-through">
                                  {formatINR(p.originalPrice)}
                                </span>
                              )}
                              {p.rating && (
                                <span className="inline-flex items-center gap-0.5 text-[#6B5F6B]">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  {Number(p.rating).toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => addToCart(p.id, 1)}
                            title="Add to Cart"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-white transition hover:bg-[#5B21B6]"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Quick Suggestion Chips (only on the latest bot message) */}
                  {!isUser &&
                    msg.suggestions &&
                    msg.suggestions.length > 0 &&
                    msg.id === messages[messages.length - 1]?.id &&
                    !loading && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => sendMessage(chip)}
                            className="rounded-full border border-[#DFD2F6] bg-white px-3 py-1 text-[11px] font-semibold text-[#5B14D6] transition hover:border-[#6D1CE8] hover:bg-[#F5EEFF]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#EAE2F8] bg-white px-4 py-3 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#6D1CE8] [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#8B5CF6] [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#C084FC]" />
                </div>
              </div>
            )}
          </div>

          {/* Input Footer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#EAE2F8] bg-white px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about gear, budget, orders..."
              className="flex-1 rounded-full border border-[#E2D6F6] bg-[#FAF7FF] px-4 py-2 text-xs sm:text-sm text-[#0D0A13] placeholder:text-[#8B7FA0] focus:border-[#6D1CE8] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-white shadow-sm transition hover:bg-[#5B21B6] hover:scale-105 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Brief 4-Second First-Open Attention Nudge Bubble */}
      {!open && showNudge && (
        <div
          onClick={() => {
            setShowNudge(false);
            setOpen(true);
          }}
          className="mb-3 flex cursor-pointer items-center gap-2.5 rounded-2xl rounded-br-sm border border-[#DFD2F6] dark:border-[#3A2E63] bg-white dark:bg-[#19142B] px-4 py-2.5 shadow-[0_14px_34px_rgba(109,40,217,0.22)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.65)] transition-all hover:scale-[1.02]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#6D28D9] dark:text-[#C4B5FD]" />
          <p className="text-xs font-semibold text-[#0D0A13] dark:text-white">
            Need help picking gear? <span className="text-[#6D28D9] dark:text-[#A78BFA]">Ask PlayX AI</span>
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowNudge(false);
            }}
            aria-label="Dismiss tip"
            className="ml-0.5 rounded-md p-0.5 text-[#8B7FA0] hover:text-[#0D0A13] dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close PlayX AI Assistant' : 'Open PlayX AI Assistant'}
        className="group relative flex h-14 items-center gap-2.5 rounded-full bg-[#6D28D9] px-4 text-white shadow-[0_10px_28px_rgba(109,40,217,0.38)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#5B21B6] active:scale-95"
      >
        {/* Subtle attention ring ONLY during the brief 4-second nudge */}
        {!open && showNudge && (
          <span className="pointer-events-none absolute inset-0 rounded-full bg-[#7C3AED]/45 animate-ping" />
        )}
        {open ? (
          <X className="relative z-10 h-5 w-5" />
        ) : (
          <>
            <div className="relative z-10">
              <MessageCircle className="h-5 w-5" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#6D1CE8]" />
            </div>
            <span className="relative z-10 hidden sm:inline font-display text-xs font-bold tracking-wide">
              PlayX AI
            </span>
          </>
        )}
      </button>
    </div>
  );
}
