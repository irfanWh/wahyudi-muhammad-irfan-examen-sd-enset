# Architecture technique — Examen Systèmes Distribués Agentiques

> **Architecture évolutive (étapes 2 à 8).** Les schémas source restent provisoires ; les images définitives seront générées après stabilisation des classes et du déploiement. Voir `STEP-6-DISCOVERY-GATEWAY-CONFIG.md`, `STEP-7-FRONTEND.md` et `STEP-8-DEVOPS.md`.

## Objectif et périmètre

POC bancaire accessible depuis navigateur/mobile : gestion des bénéficiaires (identifiant, nom, prénom, RIB, personne physique/morale) et des virements (identifiant, bénéficiaire, RIB source, montant, description, date, type NORMAL/INSTANT et statut). L'architecture doit utiliser CQRS et Event Sourcing avec Spring Boot/Axon, un assistant conversationnel **en lecture seule** connecté aux microservices par MCP, des services techniques Spring Cloud et un frontend Angular ou React.

## Composants envisagés

| Composant | Rôle | Stockage / protocole |
|---|---|---|
| frontend (React + Vite, implémenté) | Tableau de bord, formulaires, consultation, assistant IA | HTTP(S) vers Gateway |
| gateway-service | Routage réactif des API | Spring Cloud Gateway, discovery |
| discovery-service | Enregistrement et découverte des instances | Eureka Server |
| config-service | Configuration centralisée | Spring Cloud Config Server; config-repo |
| beneficiary-service | Agrégat CQRS/ES, commandes, projections et queries | Axon (gRPC 8124), H2/PostgreSQL dédié à la lecture |
| transfer-service | Agrégat CQRS/ES, commande de création et de statut, projections | Axon (gRPC 8124), H2/PostgreSQL dédié à la lecture |
| chat-bot-service | Spring AI, LLM, MCP Client, API chat | MCP vers **outils de lecture** des services métier |
| Axon Server (conteneur Compose, étape 8) | Distribution des messages Axon et Event Store | Interface 8024, gRPC interne 8124 |
| Service d'identité (étape 9) | OAuth2/OIDC, PKCE, JWT et RBAC VIEWER/OPERATOR | Keycloak en conteneur, overlay sécurisé |

Le répertoire `frontend/` contient maintenant l'application React/Vite active ; l'ancien squelette Spring généré par IntelliJ est conservé, mais n'appartient pas au réacteur Maven. Le dépôt `config-repo/native/` contient les propriétés Spring Cloud Config.

## Parcours côté commande

1. Frontend -> Gateway -> REST command controller du service concerné.
2. `CommandGateway.send(...)` -> `@CommandHandler` dans l'agrégat (décision métier).
3. Si la commande est valide, `AggregateLifecycle.apply(Event)`.
4. L'Event Store Axon conserve l'événement (en local : JPA/H2 dans chaque service ; dans Compose : Axon Server partagé) ; l'agrégat applique `@EventSourcingHandler`.
5. Un processeur d'événements `@EventHandler` matérialise la projection dans la DB de **son** service.
6. Les handlers de lecture interrogent uniquement ces projections. Mise à jour éventuellement différée (eventual consistency).

## Parcours côté lecture

Frontend -> Gateway -> REST query controller -> `QueryGateway` -> `@QueryHandler` -> repository JPA -> DTO de lecture.

Chatbot -> MCP Client -> MCP Server/outils de consultation des services métier -> `QueryGateway`. **Aucun outil MCP de création, débit ou modification de statut**. L'accès aux données doit être limité à l'utilisateur autorisé dès que la sécurité sera ajoutée.

## Bornes des services et données

- `beneficiary-service` possède le modèle de bénéficiaire, son agrégat, ses événements et sa projection.
- `transfer-service` possède le modèle de virement, son agrégat, ses événements et sa projection.
- Le champ `beneficiaryId` est une **référence logique inter-services**, pas une relation JPA `@ManyToOne` entre deux bases indépendantes.
- Les événements dans l'Event Store Axon (JPA/H2 en mode local, Axon Server partagé dans Compose) constituent la source de vérité ; les tables JPA côté lecture peuvent être reconstruites par projection. Les anciens événements de la base H2 locale ne sont pas migrés automatiquement vers le serveur.
- Ne pas partager la base de lecture des deux microservices ni accéder directement à leurs tables depuis le chatbot.
- Axon Server suffit pour les événements de cette épreuve : Kafka n'est pas requis.

## Règles métier explicitement demandées

### Beneficiary
- Vérifier la validité du RIB à la création.
- Pour le POC, une méthode privée peut simuler une API externe de vérification du RIB.
- Le simple contrôle « 24 chiffres » peut servir de test de format marocain dans une simulation, **mais n'est pas une validation bancaire réelle**.

### Transfer
- `amount > 100 DH` (100 exactement doit être refusé).
- Vérifier que le solde du compte identifié par `sourceRib` couvre le montant; méthode privée simulée autorisée.
- État initial proposé : `PENDING`.
- Transitions **proposées** : `PENDING -> EXECUTED | REJECTED | CANCELED`.
- `EXECUTED`, `REJECTED` et `CANCELED` sont terminaux dans ce POC; toute nouvelle transition est refusée.
- Refuser les montants nuls/négatifs, le statut absent et les transitions vers le même statut. Le solde simulé ne prouve pas un débit bancaire réel.
- Ces transitions sont notre politique métier de POC : l'énoncé demande de les **définir**, sans fournir sa propre matrice.

## Choix provisoires et risques

- **Java 21**, **Spring Boot 4.2.0**, **Spring Cloud 2026.0.0**, **Spring AI 2.1.0**, **Axon Framework 4.13.0**; compatibilité vérifiée par la compilation et les tests Maven.
- **H2** pour accélérer le POC (PostgreSQL peut être substitué). Chaque service métier conserve sa projection dans sa DB à lui.
- **React 19 + Vite 7** : frontend implémenté à l'étape 7, avec CSS responsive, tests React/Vitest et parcours Chrome/Playwright via Gateway.
- **Docker Compose** : images Java multi-stage, NGINX pour React, huit services incluant Axon Server, volumes H2 et Axon, GitHub Actions CI (étape 8).
- **Keycloak** intégré à l'étape 9 dans `compose.secure.yaml`, avec contrôles JWT à Gateway et au niveau des microservices, rôles VIEWER/OPERATOR et clé d'authentification interne MCP.
- Les schémas `docs/diagrams/architecture.mmd` et `docs/diagrams/domain-model.puml` sont **des sources éditables**, non des images finales. Ils devront être comparés aux classes Java et aux routes réalisées.

## Vérifications à produire ultérieurement

1. POST bénéficiaire RIB valide / invalide; GET de sa projection.
2. POST virement : 100 DH refusé, 101 DH accepté si solde suffisant, solde insuffisant refusé.
3. Transitions autorisées et interdites; GET des projections.
4. Requête MCP de lecture depuis le chatbot; aucun outil d'écriture exposé.
5. Routes Gateway + enregistrement Eureka + Config Server, puis UI et CI/CD.

## Avancement

- Étape 1 : structure Maven multi-modules établie et tests du squelette réussis.
- Étape 2 : conception technique et modèle global **documentés à titre provisoire**.
- Étape 3 : beneficiary-service CQRS/Event Sourcing, validation de RIB et tests, implémenté.
- Étape 4 : transfer-service CQRS/Event Sourcing, contrôles métier et tests des transitions, implémenté.
- Étape 5 : chatbot Spring AI et cinq outils MCP en lecture seule, intégré sans appel OpenAI réel (clé à saisir localement).
- Étape 6 : Eureka + Config Server native + Gateway WebFlux, routes métier et tests de découverte/routage, implémenté.
- Étape 7 : frontend React Nova Banking, parcours bénéficiaire/virement/chatbot, intégration Gateway et tests navigateur/mobile, implémenté.
- Étape 8 : Dockerfiles, Compose (Axon Server partagé, volumes), reverse proxy NGINX, GitHub Actions et script de smoke test, implémenté.
- Étape 9 : Keycloak OIDC/PKCE, JWT signé, RBAC, double contrôle Gateway/services et protection MCP interservices, implémenté et validé en Docker local. TLS et isolation des données par utilisateur restent des limites documentées.
