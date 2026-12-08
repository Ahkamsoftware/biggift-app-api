import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { brandConfig } from '@/config/brandConfig';
import BiggyMascot, { BiggyMood } from './BiggyMascot';
import { BiggyAction, BiggyReply, GREETING, getBiggyReply, whatsappUrl } from './biggyKnowledge';

interface ChatMessage extends BiggyReply {
  id: number;
  sender: 'bot' | 'user';
  timestamp: Date;
}

const TEASER_KEY = 'biggy-teaser-seen';
let nextId = 1;
const makeMessage = (sender: ChatMessage['sender'], reply: BiggyReply): ChatMessage => ({
  id: nextId++,
  sender,
  timestamp: new Date(),
  ...reply,
});

/** Official-style WhatsApp glyph (white), used on the green WhatsApp button. */
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
    <path d="M16.04 3C9.4 3 4 8.33 4 14.9c0 2.37.7 4.58 1.92 6.45L4 29l7.86-1.86A12.2 12.2 0 0 0 16.04 26.8C22.68 26.8 28 21.47 28 14.9S22.68 3 16.04 3Zm0 21.68c-1.9 0-3.7-.5-5.27-1.42l-.38-.22-4.66 1.1 1.13-4.43-.25-.4a9.6 9.6 0 0 1-1.5-5.2c0-5.36 4.43-9.72 9.93-9.72 5.47 0 9.9 4.36 9.9 9.72 0 5.37-4.43 9.57-9.9 9.57Zm5.45-7.27c-.3-.15-1.77-.86-2.04-.96-.28-.1-.48-.15-.68.15-.2.3-.78.96-.96 1.16-.18.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.46-.89-.78-1.49-1.75-1.66-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.62-.93-2.22-.25-.58-.5-.5-.68-.5h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1-1.04 2.45 0 1.44 1.07 2.84 1.22 3.04.15.2 2.1 3.17 5.08 4.45.71.3 1.27.48 1.7.62.72.22 1.37.19 1.88.12.57-.09 1.77-.71 2.02-1.4.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.58-.35Z" />
  </svg>
);

const ChatFloating: React.FC = () => {
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [makeMessage('bot', GREETING)]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mood, setMood] = useState<BiggyMood>('idle');
  const [showTeaser, setShowTeaser] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // "Hi, I'm BIGGY!" bubble next to the launcher, once per browser session
  useEffect(() => {
    if (sessionStorage.getItem(TEASER_KEY)) return;
    const show = setTimeout(() => setShowTeaser(true), 2500);
    const hide = setTimeout(() => setShowTeaser(false), 9000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, []);
  const dismissTeaser = () => {
    setShowTeaser(false);
    sessionStorage.setItem(TEASER_KEY, '1');
  };

  // Keep the newest message in view
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping]);

  // Focus the input on open; Escape closes
  useEffect(() => {
    if (!isExpanded) return;
    const focus = setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsExpanded(false); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(focus); document.removeEventListener('keydown', onKey); };
  }, [isExpanded]);

  const handleChatToggle = () => {
    dismissTeaser();
    setIsExpanded((open) => !open);
  };

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    setMessages((prev) => [...prev, makeMessage('user', { text: trimmed })]);
    setInputMessage('');
    setIsTyping(true);
    setMood('thinking');

    // Short, natural "typing" pause that grows a little with the answer length
    const reply = getBiggyReply(trimmed);
    const delay = Math.min(600 + reply.text.length * 6, 1600);
    later(() => {
      setIsTyping(false);
      setMessages((prev) => [...prev, makeMessage('bot', reply)]);
      setMood('happy');
      later(() => setMood('idle'), 1400);
    }, delay);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    send(inputMessage);
  };

  const runAction = (action: BiggyAction) => {
    if (action.href) {
      window.open(action.href, '_blank', 'noopener,noreferrer');
    } else if (action.to) {
      navigate(action.to);
      setIsExpanded(false);
    }
  };

  // Suggestions are only offered under the latest bot message
  const lastBotId = [...messages].reverse().find((m) => m.sender === 'bot')?.id;

  return (
    <>
      {/* WhatsApp: opens a chat with the BIGGIFT team */}
      <a
        href={whatsappUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with ${brandConfig.appName} on WhatsApp`}
        title={`WhatsApp us: ${brandConfig.contact.whatsappDisplay}`}
        className="wa-float fixed bottom-6 left-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-lg hover:shadow-xl"
      >
        <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7 relative z-10" />
      </a>

      {/* "Hi, I'm BIGGY" teaser bubble */}
      {showTeaser && !isExpanded && (
        <button
          type="button"
          onClick={handleChatToggle}
          className="biggy-teaser fixed bottom-24 right-6 z-50 max-w-[220px] rounded-2xl rounded-br-sm bg-white px-4 py-3 text-left text-sm text-gray-800 shadow-xl border border-gray-100"
        >
          <span className="font-semibold text-brand-600">Hi, I'm BIGGY! 👋</span>
          <br />
          Need help finding the perfect corporate gift?
        </button>
      )}

      {/* Launcher: BIGGY himself */}
      <button
        type="button"
        onClick={handleChatToggle}
        className={cn(
          'biggy-launcher fixed bottom-6 right-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300',
          isExpanded ? 'bg-primary text-primary-foreground' : 'bg-white ring-2 ring-primary/15'
        )}
        aria-label={isExpanded ? 'Close chat with BIGGY' : 'Chat with BIGGY'}
        aria-expanded={isExpanded}
      >
        {isExpanded ? (
          <svg className="w-5 h-5 sm:w-6 sm:h-6 biggy-pop" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <BiggyMascot size={44} className="biggy-pop" />
        )}
      </button>

      {/* Chat window */}
      {isExpanded && (
        <div
          role="dialog"
          aria-label="Chat with BIGGY"
          className="biggy-window fixed bottom-20 sm:bottom-24 right-2 sm:right-6 z-50 flex flex-col w-[calc(100vw-1rem)] max-w-sm sm:w-96 h-[min(32rem,calc(100vh-7rem))] overflow-hidden rounded-3xl bg-white shadow-2xl border border-gray-100"
        >
          {/* Header */}
          <div className="relative bg-gradient-to-br from-brand-600 to-[#B51E17] text-white px-4 py-3 flex items-center gap-3">
            <div className="relative shrink-0 w-12 h-12 rounded-2xl bg-white/95 flex items-center justify-center shadow-md">
              <BiggyMascot mood={mood} size={42} />
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#25D366] border-2 border-white biggy-online" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold leading-tight">BIGGY</h3>
              <p className="text-xs text-white/85">
                {isTyping ? 'typing…' : `${brandConfig.appName} assistant · online`}
              </p>
            </div>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              aria-label="Continue on WhatsApp"
              title="Continue on WhatsApp"
            >
              <WhatsAppIcon className="w-5 h-5" />
            </a>
            <button
              type="button"
              onClick={handleChatToggle}
              className="shrink-0 w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
              aria-label="Minimise chat"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gradient-to-b from-brand-50/40 to-white">
            {messages.map((message) => {
              const isUser = message.sender === 'user';
              return (
                <div key={message.id} className={cn('biggy-msg flex items-end gap-2', isUser ? 'justify-end biggy-msg--user' : 'justify-start')}>
                  {!isUser && (
                    <div className="shrink-0 w-7 h-7 rounded-full bg-white shadow flex items-center justify-center">
                      <BiggyMascot size={24} still />
                    </div>
                  )}
                  <div className={cn('max-w-[80%] space-y-2')}>
                    <div
                      className={cn(
                        'px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line shadow-sm',
                        isUser
                          ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-md'
                          : 'bg-white text-gray-800 border border-gray-100 rounded-2xl rounded-bl-md'
                      )}
                    >
                      {message.text}
                      <div className={cn('mt-1 text-[10px]', isUser ? 'text-primary-foreground/70 text-right' : 'text-gray-400')}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    {/* Action links from BIGGY */}
                    {!isUser && message.actions && message.actions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {message.actions.map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            onClick={() => runAction(action)}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all hover:-translate-y-0.5',
                              action.href?.includes('wa.me')
                                ? 'bg-[#25D366] text-white hover:bg-[#1EBE5A]'
                                : 'bg-brand-600 text-white hover:bg-brand-700'
                            )}
                          >
                            {action.href?.includes('wa.me') && <WhatsAppIcon className="w-3.5 h-3.5" />}
                            {action.label}
                            {!action.href?.includes('wa.me') && <span aria-hidden>→</span>}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Quick replies (latest bot message only) */}
                    {!isUser && message.id === lastBotId && !isTyping && message.suggestions && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {message.suggestions.map((s, i) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => send(s)}
                            style={{ animationDelay: `${120 + i * 70}ms` }}
                            className="biggy-chip rounded-full border border-brand-600/30 bg-white px-3 py-1 text-xs font-medium text-brand-600 hover:bg-brand-600 hover:text-white transition-colors"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {isTyping && (
              <div className="biggy-msg flex items-end gap-2">
                <div className="shrink-0 w-7 h-7 rounded-full bg-white shadow flex items-center justify-center">
                  <BiggyMascot size={24} mood="thinking" still />
                </div>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-gray-100 bg-white px-4 py-3 shadow-sm" aria-label="BIGGY is typing">
                  <span className="biggy-dot" />
                  <span className="biggy-dot" style={{ animationDelay: '0.15s' }} />
                  <span className="biggy-dot" style={{ animationDelay: '0.3s' }} />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSendMessage} className="border-t border-gray-100 bg-white p-3">
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask BIGGY about BIGGIFT…"
                maxLength={300}
                className="flex-1 rounded-full bg-gray-50 px-4"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isTyping}
                className="shrink-0 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-all hover:bg-primary/90 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
                aria-label="Send message"
              >
                <svg className="w-4 h-4 translate-x-px" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3.4 20.4 21.85 12.5a.55.55 0 0 0 0-1L3.4 3.6a.55.55 0 0 0-.76.62L4.6 11.1a1 1 0 0 0 .78.75L13 12l-7.62.15a1 1 0 0 0-.78.75l-1.96 6.88a.55.55 0 0 0 .76.62Z" />
                </svg>
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-gray-400">
              BIGGY answers questions about {brandConfig.appName} only
            </p>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatFloating;
