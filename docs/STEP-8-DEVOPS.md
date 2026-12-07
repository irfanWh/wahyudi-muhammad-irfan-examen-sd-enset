# Étape 8 — Conteneurisation et pipeline CI/CD

## Objectif (question 8 de l'examen)

Construire, tester et lancer automatiquement les six microservices Spring Boot, le
frontend React, Eureka, Spring Cloud Config, Gateway et **Axon Server** via Docker
Compose. GitHub Actions compile et teste automatiquement le projet, puis tente
un déploiement éphémère avec vérification HTTP. Aucun déploiement public n'est réalisé.

Ce dispositif est un **POC de laboratoire** et **n'est pas prêt pour la production** :
l'authentification, l'autorisation et le chiffrement entre services relèvent de l'étape 9.

## Architecture de déploiement

```text
                          http://127.0.0.1:5173
                                  |
                       frontend (NGINX 8080)
                           /queries /commands /api
                                  |
                          gateway-service:8888
                        /               |        \
         beneficiary-service:8081 transfer-service:8082 chat-bot-service:8083
               |               |                       |
         H2 projection     H2 projection        MCP HTTP lecture seule
               |               |                     /  \
               +--------Axon Server:8124-------------+  |
                         Event Store                    |
                                                          |
                                               OpenAI (clé optionnelle)

discovery-service:8761 = Eureka ; config-service:9999 = config-repo/native
Toutes les communications internes utilisent le DNS Docker.
```

**Noms d'hôtes internes :** `discovery-service`, `config-service`,
`beneficiary-service`, `transfer-service`, `chat-bot-service`,
`gateway-service`, `axonserver` et `frontend`.

- `docker/Dockerfile.spring` : build multi-stage Maven (JDK 21) et exécution
  JRE 21 en utilisateur non root ; un argument `MODULE` sélectionne le service.
- `frontend/Dockerfile` : build React Node 24 et NGINX non privilégié.
- `frontend/nginx.conf` : interface web et proxy interne vers Gateway 8888.
- `compose.yaml` : définition du réseau, des services, des dépendances,
  des healthchecks et des volumes persistants.
- `.dockerignore`, `frontend/.dockerignore` : optimisation du contexte
  de build, évitent l'inclusion des fichiers secrets.
- `.github/workflows/ci.yml` : pipeline Maven + React + Docker/Compose + smoke.
- `scripts/deploy-local.sh` : déploiement local automatisé, puis smoke test
  **en lecture seule** (ne crée pas d'opérations).
- `scripts/smoke_compose.py` : vérification HTTP via NGINX/Gateway/MCP.

## Conditions préalables

- Docker Desktop avec Docker Compose ; ressources mémoire suffisantes pour huit
  conteneurs (prévoir idéalement **6 Go** ou plus pour Docker Desktop).
- Accès réseau initial pour télécharger Maven, Node, Java, NGINX et Axon Server.
- Pas besoin d'installer Java, Maven ni Node sur l'hôte pour lancer Compose.
- Arrêter les serveurs Maven/Vite locaux avant Compose : les ports 5173, 8888, 8761 et 9999 ne doivent pas être déjà occupés.
- Les ports publiés sont tous liés à **127.0.0.1** : aucun accès distant
  aux API non protégées.

## Démarrage (depuis la racine du projet)

```bash
docker compose -f compose.yaml config --quiet
docker compose -f compose.yaml build
docker compose -f compose.yaml up -d --no-build --wait --wait-timeout 600
python3 scripts/smoke_compose.py
```

Alternative automatisée (build Maven à l'intérieur de Docker) :

```bash
bash scripts/deploy-local.sh
```

### Mode de secours pour ce Mac (Maven Central instable dans Docker)

Si les dépendances Maven expirent **dans le réseau Docker**, alors que
`mvn package` réussit depuis le Mac, utiliser :

```bash
bash scripts/deploy-local-cached.sh
```

Ce script compile les six JAR via **Maven et Java 21 installés sur le Mac**,
les copie temporairement sous `docker/.runtime-dist/` (répertoire
**ignoré par Git**), puis construit les mêmes images d'exécution via
`compose.local.yaml` + `docker/Dockerfile.runtime`. Les services lancés,
le proxy, les réseaux, les volumes et la vérification HTTP restent ceux
du fichier `compose.yaml` principal.

Le Dockerfile Maven multi-stage initial **reste la source canonique pour GitHub
Actions**. Le mode de secours n'est pas un remplacement des tests CI : il
contourne seulement les difficultés de téléchargement de Maven dans
Docker Desktop sur ce Mac.

URLs locales :

| Interface | URL |
|---|---|
| Nova Banking React | http://127.0.0.1:5173 |
| Gateway API | http://127.0.0.1:8888/queries/beneficiaries |
| Eureka Dashboard | http://127.0.0.1:8761 |
| Config Server | http://127.0.0.1:9999/gateway-service/default |
| Axon Server Dashboard | http://127.0.0.1:8024 |

Les microservices 8081, 8082 et 8083 ainsi que le port Axon gRPC 8124
**ne sont pas publiés** : ils sont accessibles uniquement dans le réseau Docker.

## Clé OpenAI privée

Le fichier existant `chat-bot-service/.env.local` est lu comme `env_file`
optionnel par Compose, **sans copie dans l'image**. L'utilisateur peut y mettre :

```properties
AI_CHAT_PROVIDER=openai
OPENAI_API_KEY=COLLER_LA_CLE_ICI
OPENAI_MODEL=gpt-4.1-mini
```

Sans clé, le mode par défaut est `AI_CHAT_PROVIDER=none` ; la découverte MCP
et les autres écrans restent utilisables. Ne **jamais** ajouter la clé dans
`compose.yaml`, Git, `Dockerfile`, `application.properties`, capture d'écran
ou message de chat.

Le fichier `.env.example` à la racine est **non secret** : il documente
uniquement des numéros de ports optionnels. Attention : certaines commandes
`docker compose config` sans `--quiet` affichent les variables d'environnement
résolues; pour éviter d'exposer une clé, utiliser **`config --quiet`**.

## Persistance / distinction des environnements

Le déploiement Compose active `AXON_SERVER_ENABLED=true` pour les deux services
métier. Leurs événements sont alors stockés par **Axon Server** dans les volumes
`axon-data`, `axon-events`, `axon-log`. Chaque service utilise sa propre
projection **H2 fichier** persistante dans `beneficiaries-data` ou
`transfers-data` ; les services ne partagent jamais de base JPA.

Les anciennes bases H2 `./data/` créées par exécution Maven locale sont
**distinctes** et ne sont pas migrées automatiquement vers Axon Server.
Ne pas réutiliser les bases locales pour Compose sans migration explicite.

Les commandes suivantes préservent les données :

```bash
docker compose stop
docker compose start
docker compose down
```

**ATTENTION :** `docker compose down -v` supprime tous les volumes, y compris
l'historique des événements et les données de démonstration. Ne l'utiliser
que si une réinitialisation destructrice est explicitement souhaitée.

## Vérification et diagnostics

```bash
docker compose ps
docker compose logs --tail=150 gateway-service
docker compose logs --tail=150 axonserver
docker compose exec frontend wget -q -O - http://127.0.0.1:8080/
python3 scripts/smoke_compose.py
```

Le smoke test effectue uniquement des **GET** et vérifie l'interface React,
les listes de bénéficiaires et de virements via Gateway, et **exactement
cinq** outils MCP en lecture seule.

Les tests d'écriture et de transitions d'état sont déjà couverts par les tests
Maven d'intégration des étapes 3-4 et le test navigateur de l'étape 7.

## Pipeline GitHub Actions

Workflow : `.github/workflows/ci.yml`.

Déclencheurs : push sur `main`, pull requests et lancement manuel.

1. **Maven** : JDK 21, cache Maven, `mvn -B -ntp verify`.
2. **Frontend** : Node 24, `npm ci`, `npm run check` (Vitest et Vite).
3. **Images Docker** : `docker compose config --quiet` et
   `docker compose build`.
4. **Déploiement éphémère** : `docker compose up -d --no-build --wait`.
5. **Validation HTTP** : `scripts/smoke_compose.py` (4 contrôles sans écriture).
6. **Parcours navigateur réel** : Chrome sur le runner, `RUN_REAL_E2E=true node frontend/e2e/full-flow.mjs` (bénéficiaire, virement et transition de statut dans les volumes éphémères).
7. **Nettoyage** : `docker compose down` en fin de workflow.

La publication d'images dans un registre et le déploiement vers un serveur
Internet ne sont **pas configurés**, faute de registre, de serveur cible,
d'identifiants et de décision de mise en production. Le script
`scripts/deploy-local.sh` automatise déjà la mise en service locale sur une
machine autorisée avec Docker. On ne publie donc aucune donnée/clé et
aucun push Git n'est nécessaire pour tester.

## Portée et limites

- Pas de Keycloak, de JWT ni de contrôle d'accès (étape 9).
- Pas de TLS pour les services internes, ni de reverse proxy HTTPS public.
- Axon Server et H2 sont utilisés en standalone (non hautement disponibles).
- Aucun traitement bancaire réel ; montants et soldes fictifs.
- Le chatbot ne reçoit que cinq outils MCP de lecture.

## Résultats vérifiés sur Mac Apple Silicon — étape 8

- Docker Compose : syntaxe valide, **8/8 conteneurs healthy** après démarrage avec
  `FRONTEND_PORT=5180` (5173 était déjà occupé par Vite sur le Mac).
- Axon Server : `/actuator/health` retourne `UP`; les services bénéficiaires
  et virements sont connectés au broker gRPC 8124.
- Build runtime local : **7 images applicatives créées avec succès** en mode
  `scripts/build-local-images.sh`.
- `mvn test` : **BUILD SUCCESS**, six modules Java, sans échec ;
  `npm run check` : **11 tests React passés**, build de production terminé.
- `SMOKE_BASE_URL=http://127.0.0.1:5180 python3 scripts/smoke_compose.py` :
  **COMPOSE_SMOKE_SUCCESS** sur les quatre vérifications.
- Navigateur Chrome : création d'un bénéficiaire, création d'un virement
  de 150,50 DH, transition `PENDING → EXECUTED`, cinq outils MCP et interface
  tactile mobile : **E2E SUCCESS**.
- Captures : `docs/screenshots/step8-dashboard-docker.png`,
  `step8-transfers-docker.png` et `step8-assistant-docker.png`.

### Deux problèmes d'intégration détectés et corrigés

1. Avec Axon Server distribué, une réponse `List<DTO>` était désérialisée comme
   collection générique et échouait après le premier enregistrement. Des enveloppes
   `BeneficiariesResponse` et `TransfersResponse` conservent maintenant les types
   des éléments. Les API REST et les outils MCP continuent d'exposer **des listes**.
2. Le statut santé de Gateway ne doit pas dépendre des instances backend durant la
   propagation des registrations Eureka. Son healthcheck utilise désormais
   **Spring Boot Actuator `/actuator/health`**, pas une route métier.

### Limite observée sur Docker Desktop

Le Dockerfile Spring multi-stage canonique a été exécuté, mais le téléchargement
de plusieurs artefacts Maven Central depuis **le réseau interne du build Docker**
a échoué sur un délai de lecture (Maven Central). Les sources compilent bien sur
l'hôte et le mode local avec JAR précompilés a fonctionné jusqu'au test navigateur.
Les builds canoniques et le workflow GitHub Actions restent à **vérifier lors du
premier run GitHub** ; il ne faut pas prétendre que la CI distante a déjà réussi.

Le port `5173` est configurable : si un autre serveur Vite l'utilise, lancer
`FRONTEND_PORT=5180 bash scripts/deploy-local-cached.sh` (interface sur 5180).
