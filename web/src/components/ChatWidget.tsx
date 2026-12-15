import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { currentLanguage, tk } from '../i18n/index.ts'
import { api } from '../lib/api.ts'
import { formatPrice } from '../lib/format.ts'
import type { ChatReply, ChatTurn } from '../lib/types.ts'
import { MessageCircleMoreIcon, SendIcon, XIcon } from 'lucide-react'
import SocialLinks from './SocialLinks.tsx'

// One bubble in the conversation
type ChatMessage =
  | { from: 'user'; text: string }
  | ({ from: 'bot' } & ChatReply)

// The conversation survives page changes and reloads, but not closing the tab
const HISTORY_KEY = 'techstore_chat'
// Older messages are dropped so sessionStorage stays small
const MAX_MESSAGES = 40
// Earlier messages sent with a new one (the API accepts at most 12): enough to understand
// "cái nào rẻ hơn?", few enough to keep AI answers fast and cheap
const MAX_HISTORY = 10

const WELCOME = tk('Xin chào! Mình là trợ lý TechStore. Bạn cần tìm sản phẩm hay muốn hỏi về giao hàng, đổi trả?')
const STARTERS = [tk('Điện thoại dưới 10 triệu'), tk('Laptop gaming'), tk('Phí giao hàng?'), tk('Chính sách đổi trả')]

function loadHistory(): ChatMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? '[]') as unknown
    return Array.isArray(saved) ? (saved as ChatMessage[]) : []
  } catch {
    return [] // broken JSON: start over
  }
}

// The conversation in the shape POST /api/v1/chat expects: text + the slugs of the cards shown
function toHistory(messages: ChatMessage[]): ChatTurn[] {
  return messages.slice(-MAX_HISTORY).map((message) =>
    message.from === 'user'
      ? { role: 'user', text: message.text }
      : {
          role: 'assistant',
          text: message.reply.slice(0, 2000),
          products: message.products?.slice(0, 4).map((product) => product.slug),
        },
  )
}

// Floating "chat with us" button + window. Answers come from POST /api/v1/chat:
// Claude when the server has an API key, otherwise a rule-based bot (FAQ, search, compare...).
// The server never remembers the conversation: every message carries the latest ones.
export default function ChatWidget() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory)
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const send = useMutation({
    mutationFn: ({ message, history }: { message: string; history: ChatTurn[] }) =>
      api<ChatReply>('/chat', { method: 'POST', body: { message, history, lang: currentLanguage() } }),
    onSuccess: (reply) => setMessages((list) => [...list, { from: 'bot', ...reply }]),
    onError: (error) => setMessages((list) => [...list, { from: 'bot', reply: error.message }]),
  })

  // Save the conversation after every change
  useEffect(() => {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES)))
  }, [messages])

  // Keep the newest message in view
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, send.isPending, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function ask(text: string) {
    const message = text.trim().slice(0, 500) // the API accepts at most 500 characters
    if (!message || send.isPending) return
    setMessages((list) => [...list, { from: 'user', text: message }])
    setDraft('')
    send.mutate({ message, history: toHistory(messages) })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    ask(draft)
  }

  // Quick replies under the last bot answer (or the starters on an empty conversation)
  const last = messages.at(-1)
  const chips = messages.length === 0 ? STARTERS.map((text) => t(text)) : last?.from === 'bot' ? last.suggestions : undefined

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label={t('Trợ lý TechStore')}
          className="flex h-[min(560px,calc(100vh-6rem))] w-[min(380px,calc(100vw-2rem))] animate-fade flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200"
        >
          <header className="flex items-center gap-3 bg-brand-600 px-4 py-3 text-white">
            <span className="grid size-9 place-items-center rounded-full bg-white/20">
              <MessageCircleMoreIcon className="size-5" />
            </span>
            <div className="flex-1">
              <p className="font-semibold leading-tight">{t('Trợ lý TechStore')}</p>
              <p className="text-xs text-white/80">{t('Trả lời tự động 24/7')}</p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                className="rounded-lg px-2 py-1 text-xs text-white/80 hover:bg-white/15 hover:text-white"
              >
                {t('Xoá hội thoại')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('Đóng')}
              className="rounded-lg p-1 hover:bg-white/15"
            >
              <XIcon />
            </button>
          </header>

          <SocialLinks variant="chat" />

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 text-sm" aria-live="polite">
            <BotBubble text={t(WELCOME)} />
            {messages.map((message, i) =>
              message.from === 'user' ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-white">
                  {message.text}
                </p>
              ) : (
                <BotAnswer key={i} answer={message} onNavigate={() => setOpen(false)} />
              ),
            )}
            {send.isPending && (
              <p className="flex w-fit gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm" aria-label={t('Đang trả lời...')}>
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="size-1.5 animate-bounce rounded-full bg-slate-400"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </p>
            )}
          </div>

          {chips && chips.length > 0 && !send.isPending && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-slate-100 px-3 py-2">
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => ask(chip)}
                  className="shrink-0 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 p-3">
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={500}
              placeholder={t('Nhập câu hỏi...')}
              aria-label={t('Nhập câu hỏi...')}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
            <button
              type="submit"
              disabled={!draft.trim() || send.isPending}
              aria-label={t('Gửi')}
              className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <SendIcon className="size-5" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? t('Đóng trợ lý') : t('Mở trợ lý chat')}
        className="grid size-14 place-items-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-white transition hover:scale-105 hover:bg-brand-700"
      >
        {open ? <XIcon className="size-6" /> : <MessageCircleMoreIcon className="size-7" />}
      </button>
    </div>
  )
}

function BotBubble({ text }: { text: string }) {
  return (
    <p className="w-fit max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-slate-700 shadow-sm">
      {text}
    </p>
  )
}

const LINK_CLASS =
  'rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-600 shadow-sm ring-1 ring-brand-100 hover:bg-brand-50'

// A bot answer: text, then product cards and links when the bot found some
function BotAnswer({ answer, onNavigate }: { answer: ChatReply; onNavigate: () => void }) {
  return (
    <div className="space-y-2">
      <BotBubble text={answer.reply} />
      {answer.products && answer.products.length > 0 && (
        <ul className="space-y-1.5">
          {answer.products.map((product) => (
            <li key={product.id}>
              <Link
                to={`/san-pham/${product.slug}`}
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-100 hover:ring-brand-300"
              >
                <img src={product.thumbnailUrl ?? ''} alt="" className="size-12 shrink-0 rounded-lg bg-slate-100 object-cover" />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-800">{product.name}</span>
                  <span className="font-semibold text-red-600">{formatPrice(product.fromPrice)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {answer.links && answer.links.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {answer.links.map((link) =>
            // Messenger / Zalo: another site, in a new tab. Shop pages: inside the app.
            /^https?:\/\//.test(link.url) ? (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_CLASS}
              >
                {link.label} ↗
              </a>
            ) : (
              <Link key={link.url} to={link.url} onClick={onNavigate} className={LINK_CLASS}>
                {link.label} →
              </Link>
            ),
          )}
        </div>
      )}
    </div>
  )
}
