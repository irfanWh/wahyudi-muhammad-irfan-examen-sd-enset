# Nova Banking — Frontend React (étape 7)

Frontend responsive de l'examen ENSET, connecté aux services Spring Boot **uniquement via la passerelle Gateway**.

## Stack

- React 19, Vite 7, JavaScript ES modules
- CSS natif modulaire, icônes Lucide
- Vitest + Testing Library (tests unitaires/composants)
- Playwright Core + Google Chrome (parcours de navigateur de bout en bout)
- Aucun mock injecté dans l'application : les écrans lisent les vrais endpoints.

## Vue d'ensemble UX

- **Dashboard** : indicateurs réels (bénéficiaires, virements, en attente, total exécuté), dernières opérations et raccourcis.
- **Bénéficiaires** : ajout physique/moral, RIB 24 chiffres, recherche, filtre, masquage du RIB, copie.
- **Virements** : création guidée, vérification du montant > 100 DH, référence au bénéficiaire, RIB source, type NORMAL/INSTANT, suivi des statuts et changements autorisés.
- **Assistant Nova AI** : chat en français, propositions de questions, cinq outils MCP en lecture seule ; affiche un message clair si OpenAI n'est pas activé.
- **Mobile** : menu latéral, grilles adaptatives, tables défilantes et formulaires adaptés.
- État de chargement, erreurs réseau, notification de succès, validation des champs et attente des projections CQRS.
- **POC uniquement** : solde simulé de 10 000 DH, aucune transaction réelle.

## Pré-requis

Le backend doit être démarré selon `docs/STEP-6-DISCOVERY-GATEWAY-CONFIG.md`, avec Gateway sur **http://localhost:8888**.

Sur ce Mac, Node 24 est installé sous `/opt/homebrew/opt/node@24/bin`. L'exécutable Node 25 présent dans le PATH global a un problème de liaison à simdjson ; utiliser Node 24 :

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/frontend
export PATH=/opt/homebrew/opt/node@24/bin:$PATH
npm ci
npm run dev
```

Ouvrir **http://127.0.0.1:5173/** dans le navigateur.

Le proxy Vite dans `vite.config.js` transmet les requêtes `/queries`, `/commands`, `/api` à Gateway sur `http://127.0.0.1:8888`. Les URLs de microservices ne sont **pas exposées ni codées en dur dans le frontend**.

En déploiement statique, il faut que le serveur web ou reverse proxy transmette ces trois chemins à Gateway : le proxy Vite ne fonctionne que dans le serveur de développement.

## Vérifications automatiques

```bash
npm run test        # Vitest : validation, API, écran bénéficiaires et virements
npm run build       # Build de production : frontend/dist/
npm run check       # Les deux
```

## Test navigateur avec vrais microservices

Ce test **crée des enregistrements fictifs** en H2 : bénéficiaire `Demo ENSET-UI`, virement de `150.50 DH`, puis passage au statut `EXECUTED`. Il capture également les écrans.

Avec les six modules backend démarrés et Vite sur 5173 :

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/frontend
export PATH=/opt/homebrew/opt/node@24/bin:$PATH
RUN_REAL_E2E=true node e2e/full-flow.mjs
```

Les captures se trouvent dans `../docs/screenshots/step7-*.png` :
- `step7-dashboard-desktop.png`
- `step7-dashboard-mobile.png`
- `step7-beneficiaries.png`
- `step7-beneficiaries-mobile.png`
- `step7-transfers.png`
- `step7-assistant.png`

Ces captures sont de la **démonstration avec données synthétiques**, pas de vrais comptes bancaires. Le test E2E ajoute des données à chaque exécution.

## Sécurité / limites

- N'utilise **jamais** une clé OpenAI dans Vite/React : elle reste côté `chat-bot-service/.env.local` (fichier Git-ignoré). Les jetons OIDC sont gardés en mémoire et ajoutés à chaque requête via l'API frontend.
- L'authentification Keycloak et les permissions VIEWER/OPERATOR sont disponibles avec l'overlay sécurisé de l'étape 9 (`VITE_AUTH_ENABLED=true` au build). Le lancement Vite classique reste un mode de développement sans login. Ne pas exposer le POC à Internet ni utiliser de vraies coordonnées bancaires.
- Le backend applique les règles métier ; les validations frontend améliorent seulement l'UX et ne remplacent pas les contrôles de l'agrégat Axon.
- Les projections CQRS sont asynchrones : l'interface attend brièvement la mise à jour après les commandes, puis actualise les listes.
- Si l'API OpenAI n'est pas activée, le chatbot ne fabrique pas de réponse et indique le problème.
- La version Docker/CI est disponible à l'étape 8 : le Dockerfile de `frontend/` construit les assets React puis les sert via NGINX qui relaie `/queries`, `/commands` et `/api` à Gateway. Voir `docs/STEP-8-DEVOPS.md`.

## Structure

```text
frontend/
├── src/
│   ├── App.jsx
│   ├── pages/          # dashboard, bénéficiaires, virements, assistant
│   ├── components/     # sidebar, topbar, dialogues et composants UI
│   ├── hooks/          # chargement des données
│   ├── lib/            # API Gateway, formatage, validation
│   └── styles/         # système de styles responsives
├── e2e/full-flow.mjs
├── public/favicon.svg
├── package.json
└── vite.config.js
```

Le dossier `frontend/` contenait précédemment un squelette Spring Boot généré lors de la préparation du projet. Il a été conservé pour éviter toute suppression non autorisée ; le **frontend actif** est le projet React/Vite et ce module ne fait pas partie du réacteur Maven.
