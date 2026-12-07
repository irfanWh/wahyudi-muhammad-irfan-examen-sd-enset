import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { initializeIdentity } from './auth/keycloak.js';
import './styles/index.css';

const root = createRoot(document.getElementById('root'));

root.render(
  <div className="auth-loading" role="status">
    <span className="auth-loading__mark">n.</span>
    <strong>Connexion sécurisée</strong>
    <p>Vérification de votre session bancaire…</p>
  </div>,
);

initializeIdentity().then(() => root.render(
  <React.StrictMode><App /></React.StrictMode>,
)).catch(() => root.render(
  <div className="auth-loading" role="alert">
    <span className="auth-loading__mark">n.</span>
    <strong>Connexion impossible</strong>
    <p>Vérifiez que le serveur d'identité Keycloak est démarré, puis actualisez la page.</p>
    <button className="btn btn--primary" onClick={() => window.location.reload()}>
      Réessayer
    </button>
  </div>,
));
