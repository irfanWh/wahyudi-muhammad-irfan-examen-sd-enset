import React from 'react';
import {
  ArrowLeftRight, Bell, ChevronRight, CircleHelp, Command, CreditCard, LayoutDashboard,
  Menu, MessageCircle, Plus, ShieldCheck, Sparkles, UsersRound, X, LogOut,
} from 'lucide-react';
import { Button } from './UI';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: 'beneficiaries', label: 'Bénéficiaires', icon: UsersRound },
  { id: 'transfers', label: 'Virements', icon: ArrowLeftRight },
  { id: 'assistant', label: 'Assistant IA', icon: MessageCircle },
];

export function Sidebar({ page, setPage, mobileOpen, setMobileOpen, onNewTransfer, canWrite = true }) {
  const navigate = (id) => { setPage(id); setMobileOpen(false); };
  return (
    <>
      {mobileOpen && <button className="sidebar-scrim" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu" />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__top">
          <button type="button" className="brand" onClick={() => navigate('dashboard')} aria-label="Nova Bank — Accueil">
            <span className="brand__mark">n<span>.</span></span>
            <span className="brand__text">nova<span>banking</span></span>
          </button>
          <button className="sidebar__close icon-button" aria-label="Fermer" onClick={() => setMobileOpen(false)}><X size={20} /></button>
        </div>

        <div className="sidebar__account">
          <div className="sidebar__account-icon"><CreditCard size={20} /></div>
          <div><strong>Espace personnel</strong><small>Compte de démonstration</small></div>
          <ChevronRight size={16} className="sidebar__account-chevron" />
        </div>

        <nav className="sidebar__navigation" aria-label="Navigation principale">
          <p className="sidebar__label">MENU PRINCIPAL</p>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`sidebar__item ${page === id ? 'sidebar__item--active' : ''}`}
              onClick={() => navigate(id)} aria-current={page === id ? 'page' : undefined}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {id === 'assistant' && <span className="sidebar__ai">AI</span>}
            </button>
          ))}
          <p className="sidebar__label sidebar__label--second">RACCOURCIS</p>
          {canWrite && <button className="sidebar__item" onClick={() => { setMobileOpen(false); onNewTransfer(); }}>
            <Plus size={19} strokeWidth={1.8} />
            <span>Nouveau virement</span>
          </button>}
        </nav>

        <div className="sidebar__bottom">
          <div className="sidebar__promo">
            <div className="sidebar__promo-symbol"><Sparkles size={18} /></div>
            <p>Vos finances, plus simples.</p>
            <span>Une expérience bancaire pensée pour vous.</span>
            <span className="sidebar__promo-glow" />
          </div>
          <div className="sidebar__security"><ShieldCheck size={16} /><span>Environnement de test</span></div>
        </div>
      </aside>
    </>
  );
}

export function Topbar({ page, mobileMenu, onNewTransfer, online, loading, canWrite = true, username = 'Démo', onLogout }) {
  const current = NAV_ITEMS.find((x) => x.id === page);
  const Icon = current?.icon || LayoutDashboard;
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button className="icon-button topbar__menu" type="button" onClick={mobileMenu} aria-label="Ouvrir le menu"><Menu size={22} /></button>
        <div className="breadcrumbs">
          <span>Espace client</span>
          <ChevronRight size={15} />
          <strong>{current?.label || 'Accueil'}</strong>
        </div>
      </div>
      <div className="topbar__actions">
        <span className={`connectivity ${online ? 'connectivity--online' : 'connectivity--offline'}`} role="status">
          <span className="connectivity__dot" />
          <span>{loading ? 'Connexion…' : online ? 'Services connectés' : 'Services indisponibles'}</span>
        </span>
        {canWrite && <button className="topbar__new" type="button" onClick={onNewTransfer}><Plus size={17} /><span>Nouveau virement</span></button>}
        <div className="topbar__avatar" title={username} aria-label={`Compte de ${username}`}>{username.slice(0, 2).toUpperCase()}</div>
        {onLogout && <button className="icon-button" type="button" aria-label="Se déconnecter" title="Déconnexion sécurisée" onClick={onLogout}><LogOut size={19}/></button>}
      </div>
    </header>
  );
}
