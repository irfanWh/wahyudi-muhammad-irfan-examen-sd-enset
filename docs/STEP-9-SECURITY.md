# Étape 9 — Sécurité de l'application bancaire distribuée (ENSET)

## Fonctionnalités réalisées

**Identité et OAuth2 / OpenID Connect**

- Keycloak **26.8.2** en conteneur, realm importé depuis `security/keycloak/realm-enset-banking.json`.
- Application React : client public `nova-banking`, Authorization Code + **PKCE S256**,
  redirection vers la page de connexion Keycloak.
- Aucune authentification par mot de passe dans les microservices.
- Access token conservé **en mémoire** par Keycloak JS, renouvelé avant chaque appel HTTP ;
  aucun JWT ni refresh token enregistré manuellement dans `localStorage`.
- Les requêtes React incluent `Authorization: Bearer <JWT>`. Une déconnexion
  Keycloak est disponible en haut à droite.

**Protection des API**

- Spring Security 7 + Resource Server OAuth2/JWT dans `gateway-service`,
  `beneficiary-service`, `transfer-service` et `chat-bot-service`.
- Signatures JWT vérifiées via les clés JWKS de Keycloak, avec vérification de
  l'émetteur du token (`iss`). Les contrôles sont appliqués à Gateway **et**
  aux microservices métier (défense en profondeur).
- Authentification stateless ; pas de session serveur ; CSRF désactivé pour les
  API Bearer sans cookie d'authentification.
- Accès anonyme interdit aux API et commandes, sauf `/actuator/health`.
- Les API MCP ne sont pas publiées sur Gateway.

**Autorisations**

| Ressource | VIEWER | OPERATOR | Sans JWT |
|---|---|---|---|
| GET `/queries/beneficiaries/**` | 200 | 200 | 401 |
| GET `/queries/transfers/**` | 200 | 200 | 401 |
| GET `/api/chat/tools` | 200 | 200 | 401 |
| POST `/api/chat` | Autorisé* | Autorisé* | 401 |
| POST `/commands/beneficiaries` | 403 | Autorisé | 401 |
| POST `/commands/transfers` | 403 | Autorisé | 401 |
| PATCH `/commands/transfers/{id}/status` | 403 | Autorisé | 401 |
| `/actuator/health` | Public | Public | Public |

* La réponse LLM nécessite la clé OpenAI privée ; les cinq outils MCP
  fonctionnent sans appel OpenAI.

Les rôles proviennent de `realm_access.roles` du JWT. Seuls `VIEWER` et
`OPERATOR` sont mappés à `ROLE_VIEWER` et `ROLE_OPERATOR` : un rôle
Keycloak inconnu ne donne aucun droit métier.

**MCP privé**

Les services de bénéficiaires et virements protègent leur endpoint `/mcp`
avec un secret interne de **32 caractères minimum** transmis dans
`X-MCP-Service-Key`. Le client MCP de `chat-bot-service` ajoute
automatiquement cette clé aux requêtes. Sans cette clé, les endpoints
`/mcp` retournent 401, même depuis le réseau interne Docker.

La clé n'est jamais transmise au navigateur et aucun outil d'écriture n'est
fourni au chatbot. En cas de clé absente / trop courte, le service refuse de
démarrer en mode sécurisé.

## Démarrer le mode sécurisé sur le Mac

Les scripts sont exécutables et préservent les fichiers de secrets existants.

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset
bash scripts/setup-security-local.sh
bash scripts/deploy-secure-local.sh
```

Le script prépare automatiquement, au premier lancement,
`.env.security.local` (permissions Unix 600) contenant un mot de passe
administrateur Keycloak aléatoire et une clé MCP interne aléatoire.
**Ne collez jamais ces valeurs dans une conversation ni un commit.**

Le script de lancement construit les six JAR avec Maven installé sur le Mac,
puis utilise le Dockerfile runtime déjà testé à l'étape 8, le réseau Compose
existant et l'overlay `compose.secure.yaml`. Le frontend est reconstruit
avec `VITE_AUTH_ENABLED=true`.

| Service | URL locale |
|---|---|
| Nova Banking sécurisée | http://127.0.0.1:5180/ |
| Connexion Keycloak | http://127.0.0.1:8090/realms/enset-banking/account/ |
| Administration Keycloak | http://127.0.0.1:8090/admin/ |
| Gateway REST avec JWT | http://127.0.0.1:8888 |
| Axon Server (local uniquement) | http://127.0.0.1:8024/ |

Le compte Keycloak administrateur du serveur master est `admin`; son mot
de passe est conservé localement dans `.env.security.local` uniquement.
Pour utiliser Nova Banking, **créer un utilisateur dans le realm
`enset-banking`** et lui attribuer le rôle `VIEWER` ou `OPERATOR`.
Ne pas utiliser l'administrateur du realm master pour les opérations bancaires.

### Comptes de démonstration

```bash
python3 scripts/provision-demo-identities.py
```

Ce script crée (ou met à jour) deux comptes de démo, l'un `VIEWER`,
l'autre `OPERATOR`. Il génère des mots de passe aléatoires **uniquement
en local**, les conserve dans `.env.security-demo.local` (permissions 600),
et ne les affiche jamais dans le terminal ou dans Git.

Ouvrir ce fichier **sur le Mac uniquement** pour se connecter depuis le
navigateur. Ne pas utiliser ces comptes pour des données bancaires réelles.

### Arrêter proprement

```bash
bash scripts/stop-secure-local.sh
```

Les conteneurs sont arrêtés ; les **volumes Docker persistants** et les
fichiers de secrets locaux sont conservés. Ne pas exécuter `down -v` sans
avoir explicitement décidé de supprimer les données.

## Vérifications réalisées

1. `mvn -B -ntp test` : **BUILD SUCCESS** ; **31 tests réussis**, 1 test
   optionnel externe ignoré.
2. `npm run check` : **11 tests React réussis** et build Vite réussi.
3. `docker compose ... config --quiet` : valide.
4. Déploiement Docker sécurisé **9 conteneurs healthy**, dont Keycloak,
   Axon Server, les six modules et l'interface NGINX.
5. `python3 scripts/smoke_security.py` : **5 requêtes anonymes refusées
   par HTTP 401**.
6. `node frontend/e2e/security-flow.mjs` : Chrome a validé :
   - authentification Keycloak via Authorization Code / PKCE ;
   - compte `VIEWER` : GET autorisé, POST refusé en **403** ;
   - compte `OPERATOR` : POST bénéficiaire accepté (**201**),
     projection CQRS lisible, POST virement accepté (**201**) ;
   - liste des cinq outils MCP conservée.
7. Tentative d'accès direct aux deux endpoints `/mcp` sans clé interne :
   refus **HTTP 401**.
8. Endpoint de santé Gateway et autres services : validé en mode conteneurisé.

### Captures pour le rapport

- `docs/screenshots/step9-keycloak-login.png` : écran réel de connexion Keycloak.
- `docs/screenshots/step9-authorized-dashboard.png` : dashboard après
  authentification et lecture des données.
- Les captures d'étape 7 et 8 restent dans le dossier.

## Pourquoi séparer `compose.yaml` et `compose.secure.yaml` ?

Le fichier `compose.yaml` de l'étape 8 reste un POC **non sécurisé**, pour
les tests autonomes historiques et CI qui n'ont pas de Keycloak. Le déploiement
à utiliser pour la démonstration sécurité de l'examen est **exclusivement**
`compose.yaml + compose.secure.yaml`.

Un lancement simple `docker compose up` **n'active pas l'authentification**.
Il est dangereux de considérer le fichier Compose de base comme un déploiement
production. Pour la démonstration, toujours utiliser `deploy-secure-local.sh`.

## Limites importantes à mentionner dans le rapport

- **POC mono-tenant**, pas de filtrage des bénéficiaires ou virements
  par propriétaire : deux utilisateurs `VIEWER` peuvent lire les mêmes
  enregistrements de la démonstration. Ce n'est **pas une banque multiclient
  prête pour la production**. Il faut ajouter le `subject` OIDC (`sub`) aux
  objets métier, contrôler son appartenance et lier les opérations à un compte.
- Keycloak utilise `start-dev` et HTTP **uniquement sur la boucle locale** :
  ne pas publier les ports sur Internet. La mise en production nécessite
  HTTPS/TLS, secrets managés, rotation de clés, gestion avancée des sessions,
  limites de débit, suivi d'audit et protection des interfaces d'administration.
- La clé MCP symétrique est stockée dans une variable d'environnement des
  conteneurs ; une architecture de production privilégierait mTLS et des
  identités de service avec autorisations fines.
- Axon Server, Eureka, Config Server et l'interface administrateur Keycloak
  ne disposent pas encore d'un plan complet de contrôle d'accès interne.
  Leur publication est limitée à `127.0.0.1` dans ce laboratoire.
- Le frontend en développement (`npm run dev`) ne requiert pas Keycloak
  tant que `VITE_AUTH_ENABLED` n'est pas défini : ne pas exposer le mode
  développement sans authentification.
- La protection JWT ne réalise ni mouvement d'argent réel ni validation
  bancaire réelle : solde, RIB et virements restent **simulés**.
- L'exécution du pipeline GitHub Actions à distance nécessitera un push ;
  aucun push n'a été effectué dans cette étape.

Références de conception : Spring Security 7 OAuth2 Resource Server et
documentation officielle Keycloak 26 pour Docker, OpenID Connect et import
de realm.
