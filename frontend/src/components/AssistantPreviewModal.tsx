import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  Info,
  Mic,
  MicOff,
  Volume2,
  Square,
} from 'lucide-react';
import { SUGGESTED_CHAT_QUESTIONS } from '../data/siteContent';
import { apiRequest, type ChatReplyEnvelope } from '../lib/api';
import { ChatMarkdown } from './ChatMarkdown';
import { LanguageSelector } from './LanguageSelector';
import { useLanguage } from '../lib/i18n';
import { useVoice } from '../lib/useVoice';

interface AssistantPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string | null;
}

interface LocalChatMsg {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  mode?: string | null;
  safetyFlag?: string | null;
}

const INITIAL_MESSAGE: LocalChatMsg = {
  id: 'welcome-1',
  sender: 'assistant',
  text: 'Hello! I am the SetHealth AI Health Assistant. I can explain blood glucose, HbA1c, blood pressure, diabetes risk estimates, compare symptoms against our 64-condition reference guide, and suggest general Indian meals. Use the microphone button for voice input or the speaker icon to hear answers aloud.',
  mode: 'system',
};

export const AssistantPreviewModal: React.FC<AssistantPreviewModalProps> = ({
  isOpen,
  onClose,
  initialPrompt,
}) => {
  const { lang, languageOption, t } = useLanguage();
  const voice = useVoice(languageOption.speechLocale);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const [messages, setMessages] = useState<LocalChatMsg[]>([INITIAL_MESSAGE]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [draft, setDraft] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const sentInitialRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    apiRequest<{ ai_provider_configured: boolean }>('/api/chat/status')
      .then((res) => setAiConfigured(res.ai_provider_configured))
      .catch(() => setAiConfigured(false));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isTyping) return;

    voice.stopSpeaking();

    const userMsg: LocalChatMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setIsTyping(true);

    try {
      const res = await apiRequest<ChatReplyEnvelope>('/api/chat/message', {
        method: 'POST',
        body: JSON.stringify({
          conversation_id: conversationId,
          message: trimmed,
          language: lang,
        }),
      });
      if (res.conversation_id > 0) {
        setConversationId(res.conversation_id);
      }
      setAiConfigured(res.ai_provider_configured);
      const botId = `bot-${res.assistant_message.id || Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: botId,
          sender: 'assistant',
          text: res.assistant_message.content,
          mode: res.assistant_message.response_mode,
          safetyFlag: res.assistant_message.safety_flag,
        },
      ]);
      if (autoSpeak) {
        voice.speak(botId, res.assistant_message.content);
      }
    } catch {
      const fallback =
        'Safe fallback: The SetHealth AI backend service is temporarily unavailable. For reliable health information visit WHO (who.int), ICMR (icmr.gov.in), or MoHFW (mohfw.gov.in). For emergencies call 112 or 108 immediately.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: fallback,
          mode: 'safe_fallback_error',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    if (isOpen && initialPrompt && sentInitialRef.current !== initialPrompt) {
      sentInitialRef.current = initialPrompt;
      void sendMessage(initialPrompt);
    }
  });

  if (!isOpen) return null;

  const clearChat = () => {
    voice.stopListening();
    voice.stopSpeaking();
    setMessages([INITIAL_MESSAGE]);
    setConversationId(null);
    setDraft('');
    setIsTyping(false);
  };

  const handleMicToggle = () => {
    if (voice.listening) {
      voice.stopListening();
    } else {
      voice.startListening((transcript) => {
        setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
      });
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-modal-title"
    >
      <div className="modal-panel wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 id="assistant-modal-title">SetHealth AI Health Assistant</h3>
              {aiConfigured !== null && (
                <span className={`status-badge-inline ${aiConfigured ? 'live' : 'fallback'}`}>
                  {aiConfigured ? (
                    <>
                      <ShieldCheck size={13} />
                      Live AI API
                    </>
                  ) : (
                    <>
                      <Info size={13} />
                      Safe Fallback Mode
                    </>
                  )}
                </span>
              )}
            </div>
            <p>Voice + {languageOption.nativeLabel} · Never diagnoses or prescribes medicines</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <LanguageSelector compact />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearChat}
              aria-label="Clear chat history"
            >
              <Trash2 size={15} aria-hidden="true" />
              Clear
            </button>
            <button
              type="button"
              className="modal-close"
              onClick={() => {
                voice.stopListening();
                voice.stopSpeaking();
                onClose();
              }}
              aria-label="Close AI assistant"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div
            className="alert-box alert-warning"
            style={{ marginBottom: 10, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                {t.emergencyText}
              </span>
            </span>
            {voice.ttsSupported && (
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                />
                {t.autoSpeak}
              </label>
            )}
          </div>

          {voice.voiceError && (
            <div className="alert-box alert-danger" style={{ padding: '7px 12px', fontSize: '0.82rem' }}>
              <span>{voice.voiceError}</span>
            </div>
          )}

          <div className="chat-shell">
            <div className="chat-messages" aria-live="polite">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-msg ${msg.sender}`}
                  style={
                    msg.safetyFlag === 'emergency'
                      ? {
                          backgroundColor: '#fee2e2',
                          borderColor: '#b91c1c',
                          color: '#7f1d1d',
                        }
                      : undefined
                  }
                >
                  <div
                    className="chat-msg-label"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <span>{msg.sender === 'user' ? 'You' : 'SetHealth AI'}</span>
                    {msg.sender === 'assistant' && voice.ttsSupported && (
                      <button
                        type="button"
                        onClick={() => voice.speak(msg.id, msg.text)}
                        aria-label={voice.speakingId === msg.id ? t.stopSpeaking : t.speak}
                        title={voice.speakingId === msg.id ? t.stopSpeaking : t.speak}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: voice.speakingId === msg.id ? '#b91c1c' : '#1677d2',
                          cursor: 'pointer',
                          padding: 2,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: '0.72rem',
                          fontWeight: 600,
                        }}
                      >
                        {voice.speakingId === msg.id ? (
                          <>
                            <Square size={12} /> {t.stopSpeaking}
                          </>
                        ) : (
                          <>
                            <Volume2 size={13} /> {t.speak}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {msg.sender === 'assistant' ? (
                    <ChatMarkdown text={msg.text} />
                  ) : (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="chat-msg assistant" aria-label="Assistant is typing">
                  <div className="chat-msg-label">SetHealth AI</div>
                  <div className="chat-typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="chat-suggestions" aria-label="Suggested health questions">
              {SUGGESTED_CHAT_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="chat-suggestion-btn"
                  onClick={() => void sendMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              className="chat-composer"
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(draft);
              }}
            >
              <button
                id="chat-mic-btn"
                type="button"
                className={`btn ${voice.listening ? 'btn-primary' : 'btn-secondary'}`}
                onClick={handleMicToggle}
                aria-label={voice.listening ? t.stopListening : t.listen}
                title={voice.listening ? t.stopListening : `${t.listen} (${languageOption.nativeLabel})`}
                style={
                  voice.listening
                    ? { backgroundColor: '#b91c1c', borderColor: '#b91c1c' }
                    : undefined
                }
              >
                {voice.listening ? (
                  <MicOff size={16} aria-hidden="true" />
                ) : (
                  <Mic size={16} aria-hidden="true" />
                )}
              </button>
              <input
                id="chat-input"
                type="text"
                className="form-input"
                placeholder={voice.listening ? 'Listening...' : t.chatPlaceholder}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                aria-label="Message input"
              />
              <button
                id="chat-send-btn"
                type="submit"
                className="btn btn-primary"
                disabled={!draft.trim() || isTyping}
                aria-label="Send message"
              >
                <Send size={16} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
