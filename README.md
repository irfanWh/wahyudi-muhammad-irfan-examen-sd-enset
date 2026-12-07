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

Les répertoires `frontend/`, `config-repo/` et `docs/` sont conservés pour les étapes ultérieures ; leurs applications Spring Boot générées automatiquement ne sont pas incluses dans le reactor Maven.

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

Les étapes 3 à 6 sont implémentées : gestion des bénéficiaires et virements avec CQRS/Event Sourcing, assistant Spring AI/MCP en lecture seule, Eureka, Gateway et Config Server.

Documentation de démarrage et configuration centralisée : `docs/STEP-6-DISCOVERY-GATEWAY-CONFIG.md`. Les configurations natives sont dans `config-repo/native/`. Le frontend, les conteneurs Docker et la sécurité seront traités aux prochaines étapes.

## Consignes de remise

- Repository GitHub privé pendant le développement, public à la fin selon le sujet
- Commits réguliers (intervalle de 15 minutes pendant l'épreuve)
- Remplir la Google Sheet prévue par le professeur
- Inclure dans le rapport PDF les preuves et captures de tests
- Ne jamais pousser de secrets, tokens, mots de passe ou fichiers `.env`
