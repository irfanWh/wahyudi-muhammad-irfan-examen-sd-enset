# Étape 5 — Assistant bancaire Spring AI + MCP

## Ce qui est implémenté

- `beneficiary-service` (8081) expose un serveur MCP HTTP `/mcp`, uniquement avec
  `list_beneficiaries` et `get_beneficiary_by_id` via Axon `QueryGateway`.
- `transfer-service` (8082) expose un autre serveur MCP HTTP `/mcp`, uniquement avec
  `list_transfers`, `list_transfers_by_status` et `get_transfer_by_id` via Axon `QueryGateway`.
- `chat-bot-service` (8083) est un client MCP des deux services, avec un
  `ChatClient` Spring AI utilisant OpenAI quand il est activé.
- Aucun outil d'écriture, commande de création de virement, modification ou annulation
  n'est exposé à l'assistant.
- Pour ce POC, les services ne sont pas encore protégés par Keycloak ; **n'utiliser
  que des données de démonstration**. La sécurisation fait partie de l'étape 9.

## Ajouter manuellement ta clé OpenAI (obligatoire pour parler au LLM)

Ouvre dans IntelliJ le fichier **`chat-bot-service/.env.local`** (fichier caché).
Il existe déjà, mais **n'a aucune clé**. Change uniquement ces deux lignes :

```properties
AI_CHAT_PROVIDER=openai
OPENAI_API_KEY=COLLE_TA_CLE_ICI
```

Optionnel : `OPENAI_MODEL=gpt-4.1-mini` (modèle de démonstration).

Ce fichier est ignoré par Git (`.gitignore`) et son accès est limité au
compte utilisateur local (`chmod 600`).
**Ne copie jamais ta clé dans `application.properties`, `README.md`, `.env.example`,
une capture d'écran, un commit ou cette conversation.**

L'API OpenAI requiert une clé et éventuellement un solde/crédit API :
l'abonnement ChatGPT n'est pas un crédit API.

## Démarrer en local (3 terminaux séparés)

Toujours Java 21. Depuis la racine du dépôt, dans chaque terminal :

**Terminal 1**
```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/beneficiary-service
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
../mvnw spring-boot:run
```

**Terminal 2**
```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/transfer-service
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
../mvnw spring-boot:run
```

**Terminal 3** (démarrer le dernier, car ses clients MCP initialisent les connexions) :
```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/chat-bot-service
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
../mvnw spring-boot:run
```

Le fichier `.env.local` est importé automatiquement depuis le dossier du
`chat-bot-service` au démarrage (via `spring.config.import`).
Si tu utilises une Run Configuration IntelliJ, définis le répertoire de
travail (working directory) à `$PROJECT_DIR$/chat-bot-service`, sinon l'import
du fichier privé peut ne pas être trouvé.

Sans clé, le mode `AI_CHAT_PROVIDER=none` permet de vérifier les clients MCP,
mais POST `/api/chat` répondra **503**, et aucune requête OpenAI n'est envoyée.

## Routes disponibles

### Découvrir les outils MCP
```bash
curl http://localhost:8083/api/chat/tools
```

Réponse attendue : noms des **cinq** outils de consultation distants.

### Interroger OpenAI avec MCP
```bash
curl -X POST http://localhost:8083/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"Quels sont les virements en attente ?"}'
```

`{"answer":"..."}` est la réponse attendue si ta clé OpenAI est active,
que les deux serveurs MCP tournent et qu'OpenAI est accessible.

## Tests automatisés (sans utiliser ni révéler la clé)

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
./mvnw test
```

Les tests du chatbot désactivent les appels à OpenAI et les clients MCP distants,
pour ne pas faire de requêtes payantes ni dépendre de services déjà démarrés.

## Limites à signaler

- La validité réelle de la clé, la facturation et une réponse d'OpenAI ne peuvent
  être confirmées **avant que tu ajoutes toi-même ta clé**.
- Les MCP serveurs doivent être accessibles au démarrage du chatbot ;
  les URL par défaut ciblent `localhost:8081` et `localhost:8082`.
  Plus tard, dans Docker, remplace ces valeurs par les DNS internes des services.
- Les événements sont stockés temporairement en H2/JPA ; l'intégration Axon
  Server partagée sera vérifiée lors de l'intégration distribuée.
- Ne fournir au LLM que des données de test jusqu'à mise en place de
  l'authentification, des autorisations et de la limitation d'accès aux données.

## Test d'intégration MCP réel (sans appeler OpenAI)

Démarrer d'abord `beneficiary-service` et `transfer-service`, puis, dans
un autre terminal :

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/chat-bot-service
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
RUN_LIVE_MCP_TEST=true ../mvnw -Dtest=McpLiveIntegrationTests test
```

Ce test connecte deux **vrais serveurs MCP** et appelle leurs outils de lecture,
sans générer d'appel payant au modèle OpenAI. Il est volontairement **ignoré**
dans `mvn test` classique si `RUN_LIVE_MCP_TEST` n'est pas défini.

Pour tester le dialogue naturel, active ensuite ta clé dans `.env.local`
et redémarre uniquement `chat-bot-service`, puis appelle `POST /api/chat`.
Un vrai appel OpenAI ne peut pas être vérifié avant que tu insères toi-même
la clé valide.
