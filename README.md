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

Les étapes 3 à 7 sont implémentées : services métier CQRS/Event Sourcing, assistant Spring AI/MCP en lecture seule, Eureka, Gateway, Config Server et interface React responsive.

Guides : `docs/STEP-6-DISCOVERY-GATEWAY-CONFIG.md` pour les microservices et `docs/STEP-7-FRONTEND.md` + `frontend/README.md` pour React. Les captures UX sont dans `docs/screenshots/step7-*.png`. Il reste les conteneurs/CI (étape 8) et la sécurité (étape 9).

## Consignes de remise

- Repository GitHub privé pendant le développement, public à la fin selon le sujet
- Commits réguliers (intervalle de 15 minutes pendant l'épreuve)
- Remplir la Google Sheet prévue par le professeur
- Inclure dans le rapport PDF les preuves et captures de tests
- Ne jamais pousser de secrets, tokens, mots de passe ou fichiers `.env`
