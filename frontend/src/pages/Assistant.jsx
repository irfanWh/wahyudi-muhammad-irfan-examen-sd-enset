import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUp, BookOpenText, Bot, CircleCheck, Clock3, MessageCircle, Send, ShieldCheck, Sparkles, WandSparkles } from 'lucide-react';
import { bankApi } from '../lib/api';
import { Button, PageIntro } from '../components/UI';

const SUGGESTIONS = [
  { text: 'Quels sont mes virements en attente ?', icon: Clock3 },
  { text: 'Peux-tu lister mes bénéficiaires ?', icon: BookOpenText },
  { text: 'Combien de virements ont été exécutés ?', icon: CircleCheck },
];
const WELCOME = {
  id: 'welcome', role: 'assistant',
  text: 'Bonjour ! Je suis Nova AI, votre assistant de consultation. Je peux vous aider à retrouver vos bénéficiaires et à comprendre l’état de vos virements. Que souhaitez-vous savoir ?',
};

export default function Assistant({ onNavigate }) {
  const [messages, setMessages] = useState([WELCOME]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [toolCount, setToolCount] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => {
    let active = true;
    bankApi.chatbotTools().then((tools) => { if (active) setToolCount(tools.length); })
      .catch(() => { if (active) setToolCount(0); });
    return () => { active = false; };
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, sending]);

  async function ask(text = message) {
    const prompt = text.trim();
    if (!prompt || prompt.length > 2000 || sending) return;
    setMessages((old) => [...old, { id: crypto.randomUUID(), role: 'user', text: prompt }]);
    setMessage('');
    setSending(true);
    try {
      const result = await bankApi.askAssistant(prompt);
      setMessages((old) => [...old, {
        id: crypto.randomUUID(), role: 'assistant',
        text: result?.answer?.trim() || 'Je n’ai pas pu générer de réponse. Réessayez.',
      }]);
    } catch (error) {
      const isUnavailable = error.status === 503 || error.status === 0;
      setMessages((old) => [...old, {
        id: crypto.randomUUID(), role: 'error',
        text: isUnavailable
          ? 'L’assistant n’est pas disponible pour le moment. Vérifiez les trois microservices ainsi que la clé OpenAI dans chat-bot-service/.env.local.'
          : error.message,
      }]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="page page--assistant">
      <PageIntro eyebrow="VOTRE CONSEILLER NUMÉRIQUE" title="Assistant Nova AI"
        description="Posez des questions sur vos bénéficiaires et vos virements, en langage naturel." />
      <div className="assistant-layout">
        <aside className="assistant-info">
          <div className="assistant-info__avatar"><Sparkles size={29}/></div>
          <p className="eyebrow">NOVA INTELLIGENCE</p>
          <h2>Les réponses dont vous avez besoin, à portée de main.</h2>
          <p>Explorez facilement vos données bancaires grâce à notre assistant connecté aux microservices via MCP.</p>
          <div className="assistant-info__feature"><span><ShieldCheck size={19}/></span><div><strong>Lecture seule</strong><small>Aucune création ni modification de virement</small></div></div>
          <div className="assistant-info__feature"><span><WandSparkles size={19}/></span><div><strong>Connecté à vos données</strong><small>Consultation des services via des outils MCP</small></div></div>
          <div className="assistant-info__status"><span className={`assistant-info__status-dot ${toolCount ? 'assistant-info__status-dot--on' : ''}`}/>
            {toolCount === null ? 'Vérification des outils…' : toolCount === 5 ? '5 outils de consultation disponibles' : toolCount ? `${toolCount} outils disponibles` : 'Outils MCP indisponibles'}</div>
        </aside>

        <section className="chat-box" aria-label="Conversation avec Nova AI">
          <div className="chat-box__header">
            <div className="chat-box__identity"><span className="chat-box__bot"><Bot size={21}/></span>
              <div><strong>Nova AI</strong><small><span className="chat-box__online-dot"/> Assistant de consultation</small></div></div>
            <span className="chat-box__mode"><ShieldCheck size={14}/> Lecture seule</span>
          </div>

          <div className="chat-box__body" role="log" aria-live="polite" aria-relevant="additions text">
            <div className="chat-box__day">Votre conversation</div>
            {messages.map((entry) => (
              <div className={`chat-message chat-message--${entry.role}`} key={entry.id}>
                {entry.role !== 'user' && <div className="chat-message__avatar">{entry.role === 'error' ? <AlertCircle size={17}/> : <Sparkles size={17}/>}</div>}
                <div className="chat-message__content">
                  <p>{entry.text}</p>
                  {entry.role === 'error' && <small>Les réponses du modèle nécessitent une clé API active.</small>}
                </div>
              </div>
            ))}
            {messages.length === 1 && <div className="chat-suggestions"><p>Vous pouvez essayer :</p>
              {SUGGESTIONS.map(({ text, icon: Icon }) => <button key={text} disabled={sending}
                onClick={() => ask(text)}><Icon size={17}/><span>{text}</span><ArrowUp size={16}/></button>)}
            </div>}
            {sending && <div className="chat-message chat-message--assistant"><div className="chat-message__avatar"><Sparkles size={17}/></div>
              <div className="chat-message__content chat-message__content--typing" aria-label="Nova AI prépare une réponse"><i/><i/><i/></div></div>}
            <span ref={endRef} />
          </div>

          <form className="chat-box__composer" onSubmit={(e) => { e.preventDefault(); ask(); }}>
            <label className="sr-only" htmlFor="chat-input">Votre question</label>
            <textarea ref={inputRef} id="chat-input" rows={2} placeholder="Posez votre question à Nova AI…"
              value={message} onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(); } }}
              maxLength={2000} disabled={sending} />
            <button type="submit" className="chat-send" disabled={sending || !message.trim()} aria-label="Envoyer la question"><ArrowUp size={19}/></button>
            <div className="chat-box__composer-meta"><span>Entrée pour envoyer · Maj + Entrée pour une nouvelle ligne</span><span>{message.length}/2000</span></div>
          </form>
        </section>
      </div>
      <div className="assistant-disclaimer"><ShieldCheck size={16}/> Assistant expérimental connecté uniquement à des données de démonstration. Vérifiez toute information importante dans vos relevés.</div>
    </div>
  );
}
