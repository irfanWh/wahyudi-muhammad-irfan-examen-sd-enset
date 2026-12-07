# Examen Systèmes Distribués Agentiques — ENSET

POC bancaire de gestion des bénéficiaires et des virements, à construire étape par étape.

## Structure Maven

Le `pom.xml` racine est un agrégateur Maven (`packaging=pom`) et déclare six modules :

- `beneficiary-service` — gestion des bénéficiaires, CQRS et Event Sourcing
- `transfer-service` — gestion des virements et transitions d'état
- `chat-bot-service` — assistant IA connecté aux lectures métier via MCP
- `discovery-service` — découverte des services
- `gateway-service` — API Gateway réactive
- `config-service` — configuration centralisée

Le répertoire `frontend/` contient désormais l’application **React/Vite Nova Banking** (étape 7), en plus de son ancien squelette Spring généré et conservé. Le frontend n’est pas un module du réacteur Maven. `config-repo/native/` contient les configurations centralisées.

## Pré-requis

Java 21 et Maven 3. Pour utiliser Java 21 sur macOS :

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
`

## Vérifications

Depuis la racine :

```bash
./mvnw validate
./mvnw test
```

Les étapes 3 à 9 sont implémentées : services métier CQRS/Event Sourcing, assistant Spring AI/MCP en lecture seule, Eureka, Gateway, Config Server, frontend React, infrastructure Docker/CI et sécurité OAuth2/Keycloak/JWT (mode Compose sécurisé).

Guides : `docs/STEP-6-DISCOVERY-GATEWAY-CONFIG.md` (microservices), `docs/STEP-7-FRONTEND.md` (React), `docs/STEP-8-DEVOPS.md` (Docker/CI) et **`docs/STEP-9-SECURITY.md`** (Keycloak/JWT/RBAC/MCP). Les captures de preuves sont dans `docs/screenshots/step7-*.png`, `step8-*.png` et `step9-*.png`.

Les [tests API dans Swagger UI](docs/SWAGGER-API-TESTS.md) documentent les réponses HTTP capturées pour les trois services et les contrôles JWT.

### Lancement Docker (étape 8)

```bash
docker compose config --quiet
bash scripts/deploy-local.sh
```

Interface : `http://127.0.0.1:5173/` ; dashboard Axon Server : `http://127.0.0.1:8024/`. Les ports publiés sont limités à `127.0.0.1`. Le script de vérification n'effectue **aucune mutation métier** et les cinq outils MCP restent en lecture seule.

## Consignes de remise

- Repository GitHub privé pendant le développement, public à la fin selon le sujet
- Commits réguliers (intervalle de 15 minutes pendant l'épreuve)
- Remplir la Google Sheet prévue par le professeur
- Inclure dans le rapport PDF les preuves et captures de tests
- Ne jamais pousser de secrets, tokens, mots de passe ou fichiers `.env`

## Mode sécurisé — étape 9 (Keycloak + OAuth2)

Le mode Compose de base reste réservé aux tests de démonstration antérieurs
sans authentification. Pour **activer réellement la sécurité** :

```bash
bash scripts/deploy-secure-local.sh
python3 scripts/provision-demo-identities.py
```

Ouvrir **http://127.0.0.1:5180/** pour utiliser l'interface sécurisée.
Les deux comptes `VIEWER` (lecture) et `OPERATOR` (lecture/écriture)
ont des identifiants aléatoires enregistrés uniquement sur ce Mac dans
`.env.security-demo.local`, ignoré par Git. Les secrets de l'instance Keycloak
et les clés MCP sont dans `.env.security.local`, également ignoré par Git.

La procédure et les résultats des tests se trouvent dans
**`docs/STEP-9-SECURITY.md`**. Arrêt sans suppression des volumes :
`bash scripts/stop-secure-local.sh`.

**Limite :** POC mono-tenant, sans HTTPS public ni isolation des données par
utilisateur. N'utiliser ni comptes ni informations bancaires réels.
