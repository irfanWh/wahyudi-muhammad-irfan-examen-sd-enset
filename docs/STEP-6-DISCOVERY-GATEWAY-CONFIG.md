# Étape 6 — Services techniques : Eureka, Config Server, Gateway

Cette étape complète les services techniques de l'examen sans toucher aux règles CQRS/ES
et aux outils MCP des étapes précédentes.

## Stack vérifiée

- Java 21, Spring Boot **4.2.0**, Spring Cloud **2026.0.0**
- Eureka Server : `discovery-service` sur **8761**
- Spring Cloud Config Server (backend local **native**) : `config-service` sur **9999**
- Spring Cloud Gateway **WebFlux** : `gateway-service` sur **8888**
- Services métier : `beneficiary-service` **8081**, `transfer-service` **8082**
- Chatbot : `chat-bot-service` **8083**
- Le routage dynamique des destinations utilise `lb://service-id`, résolu via Eureka
  et Spring Cloud LoadBalancer.

## Configuration centralisée

Les fichiers de configuration partagés sont stockés sous
`config-repo/native/` :

- `application.properties` : propriété de démonstration commune, sans secret
- `beneficiary-service.properties`, `transfer-service.properties`,
  `chat-bot-service.properties` : indicateurs documentant le mode POC
- `gateway-service.properties` : **les cinq routes API**, configurées côté Config Server

Le serveur utilise `spring.profiles.active=native` et le répertoire
`file:${CONFIG_REPO_LOCATION:../config-repo/native}`, calculé depuis le dossier
de travail de `config-service`. Il s'agit d'un backend filesystem pour l'examen,
**pas** d'un backend Git externe ni d'un serveur de configuration de production.
Au besoin, définir `CONFIG_REPO_LOCATION` vers le chemin absolu du dossier native.

Les trois services métier et Gateway utilisent
`spring.config.import=optional:configserver:http://localhost:9999`.
`optional` permet aux applications métier de fonctionner seules en cas d'absence du
Config Server; **les routes Gateway centralisées nécessitent néanmoins le serveur**.
Les tests Maven isolés désactivent le client Config et l'enregistrement Eureka.

## Démarrage et ordre

Dans **six terminaux séparés**, depuis la racine du projet
`~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset` :

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
```

Démarrer dans cet ordre (chaque commande depuis son propre terminal) :

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/discovery-service
../mvnw spring-boot:run
```

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/config-service
../mvnw spring-boot:run
```

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/beneficiary-service
../mvnw spring-boot:run
```

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/transfer-service
../mvnw spring-boot:run
```

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/chat-bot-service
../mvnw spring-boot:run
```

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset/gateway-service
../mvnw spring-boot:run
```

Le registre Eureka utilise une découverte périodique : juste après le démarrage,
des routes Gateway peuvent temporairement renvoyer **503** pendant la propagation
des instances enregistrées. Après que le client Eureka a actualisé son registre,
les mêmes routes deviennent opérationnelles.

## Vérifications manuelles

**Eureka dashboard** : http://localhost:8761

```bash
curl -H "Accept: application/json" http://localhost:8761/eureka/apps
```

Les applications enregistrées doivent inclure
`BENEFICIARY-SERVICE`, `TRANSFER-SERVICE`, `CHAT-BOT-SERVICE`
et `GATEWAY-SERVICE`.

**Config Server** :

```bash
curl http://localhost:9999/gateway-service/default
curl http://localhost:9999/beneficiary-service/default
```

La première réponse inclut les propriétés de routage provenant de
`config-repo/native/gateway-service.properties`.

**Consultation via Gateway** :

```bash
curl http://localhost:8888/queries/beneficiaries
curl http://localhost:8888/queries/transfers
curl http://localhost:8888/api/chat/tools
```

Gateway conserve les chemins métier d'origine, sans StripPrefix.
Les routes centralisées sont :

| Route | Destination Eureka |
|---|---|
| `/commands/beneficiaries/**` | `beneficiary-service` |
| `/queries/beneficiaries/**` | `beneficiary-service` |
| `/commands/transfers/**` | `transfer-service` |
| `/queries/transfers/**` | `transfer-service` |
| `/api/chat` et `/api/chat/**` | `chat-bot-service` |

Le chatbot conserve la configuration privée de sa clé API dans
`chat-bot-service/.env.local`, ignorée par Git.

## Tests automatiques

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
./mvnw test
```

Des tests supplémentaires vérifient :

- Le démarrage du serveur Eureka
- Les définitions de routes Gateway avec WebFlux
- L'accès HTTP réel du Config Server à ses propriétés native
- L'absence de régression sur les services métier / les outils MCP
- Les tests métier s'exécutent sans infrastructure externe

## Limites et prochaines étapes

- Il n'y a pas encore de conteneurs Docker, de CI/CD, ni de Keycloak.
- En local, les services utilisent leurs bases H2/JPA. Le déploiement partagé
  d'Axon Server reste à finaliser à l'étape d'intégration/déploiement.
- Aucun service n'est sécurisé pour de vraies données bancaires, ne pas exposer
  les ports au réseau public et n'utiliser que des données synthétiques.
- Le Config Server utilise un répertoire local; pour un déploiement réel,
  choisir un backend persistant et contrôler l'accès aux propriétés.
