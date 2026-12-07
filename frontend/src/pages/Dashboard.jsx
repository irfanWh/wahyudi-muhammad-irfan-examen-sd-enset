import React from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, ArrowLeftRight, CheckCheck, CircleDot, Plus, Sparkles, UsersRound, Wallet } from 'lucide-react';
import { amountMAD, personName, shortDate } from '../lib/format';
import { Avatar, Badge, Button, EmptyState, LoadingState, PersonLine, SectionHeading, TableChevron } from '../components/UI';

function Metric({ icon: Icon, title, value, sub, accent = 'purple' }) {
  return (
    <article className="metric-card">
      <span className={`metric-card__icon metric-card__icon--${accent}`}><Icon size={22} strokeWidth={1.8} /></span>
      <span className="metric-card__title">{title}</span>
      <div className="metric-card__value">{value}</div>
      <span className="metric-card__sub">{sub}</span>
      <span className="metric-card__corner" aria-hidden="true"><ArrowUpRight size={18} /></span>
    </article>
  );
}

export default function Dashboard({ beneficiaries, transfers, loading, onNewTransfer, onNewBeneficiary, setPage }) {
  const pending = transfers.filter((x) => x.status === 'PENDING').length;
  const executed = transfers.filter((x) => x.status === 'EXECUTED');
  const volume = executed.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const recentTransfers = [...transfers].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  const peopleById = new Map(beneficiaries.map((b) => [b.id, b]));
  const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  return (
    <div className="page page--dashboard">
      <div className="dashboard-welcome">
        <div><p className="eyebrow">VOTRE ESPACE BANCAIRE</p><h1>Bonjour, bienvenue <span className="wave" aria-label="bonjour">✳</span></h1>
          <p>Voici l’essentiel de votre activité bancaire.</p></div>
        <span className="dashboard-welcome__date">{date}</span>
      </div>

      <section className="hero-card">
        <div className="hero-card__text">
          <span className="hero-card__pill"><Sparkles size={14} /> Votre banque, plus intuitive</span>
          <h2>Vos virements.<br /><em>En toute simplicité.</em></h2>
          <p>Ajoutez vos bénéficiaires, effectuez vos virements et retrouvez chaque opération au même endroit.</p>
          <div className="hero-card__buttons">
            <Button className="btn--hero" icon={ArrowUpRight} onClick={onNewTransfer}>Effectuer un virement</Button>
            <button type="button" className="hero-card__link" onClick={() => setPage('beneficiaries')}>Mes bénéficiaires <ArrowRight size={17} /></button>
          </div>
        </div>
        <div className="hero-card__art" aria-hidden="true">
          <div className="hero-orbit hero-orbit--outer" />
          <div className="hero-orbit hero-orbit--inner" />
          <div className="hero-card__bubble hero-card__bubble--one"><ArrowUpRight size={22} /></div>
          <div className="hero-card__bubble hero-card__bubble--two"><CheckCheck size={18} /></div>
          <div className="hero-credit">
            <div className="hero-credit__header"><span className="hero-credit__chip">n.</span><span>NOVA</span></div>
            <div className="hero-credit__signal">⌁</div>
            <div className="hero-credit__digits">•••• &nbsp; •••• &nbsp; •••• &nbsp; 2026</div>
            <div className="hero-credit__bottom"><span>COMPTE DÉMONSTRATION</span><span className="hero-credit__circles"><i /><i /></span></div>
          </div>
        </div>
      </section>

      <div className="metrics-grid">
        <Metric icon={UsersRound} title="Bénéficiaires" value={loading ? '—' : beneficiaries.length} sub="Dans votre répertoire" accent="purple" />
        <Metric icon={ArrowLeftRight} title="Virements" value={loading ? '—' : transfers.length} sub="Toutes opérations" accent="blue" />
        <Metric icon={CircleDot} title="En attente" value={loading ? '—' : pending} sub="En cours de traitement" accent="orange" />
        <Metric icon={Wallet} title="Volume exécuté" value={loading ? '—' : amountMAD(volume)} sub="Montant total des virements exécutés" accent="green" />
      </div>

      <div className="dashboard-columns">
        <section className="surface-card recent-card">
          <SectionHeading eyebrow="ACTIVITÉ RÉCENTE" title="Derniers virements" action={<button className="text-action" onClick={() => setPage('transfers')}>Tout voir <ArrowRight size={16} /></button>} />
          {loading ? <LoadingState rows={3} /> : recentTransfers.length === 0 ? (
            <EmptyState icon={ArrowLeftRight} title="Aucun virement pour le moment"
              description="Votre historique apparaîtra ici dès votre première opération."
              action={<Button variant="outline" icon={Plus} onClick={onNewTransfer}>Créer un virement</Button>} />
          ) : (
            <div className="recent-rows">
              {recentTransfers.map((transfer) => (
                <button key={transfer.id} type="button" className="recent-row" onClick={() => setPage('transfers')}>
                  <span className="recent-row__mark"><ArrowUpRight size={19} /></span>
                  <span className="recent-row__info">
                    <strong>{personName(peopleById.get(transfer.beneficiaryId))}</strong>
                    <small>{shortDate(transfer.date)} · {transfer.type === 'INSTANT' ? 'Instantané' : 'Normal'}</small>
                  </span>
                  <span className="recent-row__right"><strong>{amountMAD(transfer.amount)}</strong><Badge status={transfer.status} /></span>
                  <TableChevron />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card contacts-card">
          <SectionHeading eyebrow="RÉPERTOIRE" title="Mes bénéficiaires" action={<button className="icon-button icon-button--muted" onClick={onNewBeneficiary} aria-label="Ajouter un bénéficiaire"><Plus size={19}/></button>} />
          {loading ? <LoadingState rows={3} /> : beneficiaries.length === 0 ? (
            <EmptyState icon={UsersRound} title="Votre liste est vide"
              description="Ajoutez un bénéficiaire pour réaliser votre premier virement."
              action={<Button variant="outline" icon={Plus} onClick={onNewBeneficiary}>Ajouter</Button>} />
          ) : (
            <div className="contact-list">
              {beneficiaries.slice(0, 4).map((person) => <div className="contact-list__row" key={person.id}><PersonLine person={person} /></div>)}
            </div>
          )}
          <div className="contacts-card__footer"><button onClick={() => setPage('beneficiaries')}>Gérer les bénéficiaires <ArrowRight size={16}/></button></div>
        </section>
      </div>

      <button className="assistant-teaser" type="button" onClick={() => setPage('assistant')}>
        <span className="assistant-teaser__symbol"><Sparkles size={24}/></span>
        <span className="assistant-teaser__body"><strong>Une question sur vos virements ?</strong><small>Votre assistant IA peut consulter vos opérations et vos bénéficiaires en lecture seule.</small></span>
        <span className="assistant-teaser__cta">Discuter avec Nova AI <ArrowRight size={17}/></span>
      </button>
      <div className="dashboard-footnote">✦ Environnement de démonstration · Aucun mouvement bancaire réel n’est effectué.</div>
    </div>
  );
}
