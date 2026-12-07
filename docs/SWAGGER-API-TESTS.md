# Tests des API dans Swagger UI

Les captures du 7 décembre 2026 ont été prises dans Google Chrome headless avec Playwright. Chaque scénario a été exécuté avec **Try it out → Execute** dans l'interface du service. Les codes et les corps visibles dans **Server response** proviennent des réponses HTTP. Les RIB et les comptes de test sont fictifs. Swagger a envoyé les JWT signés par une instance Keycloak temporaire avec le flux OIDC Authorization Code + PKCE. Les jetons ont été masqués dans le bloc cURL après l'exécution, avant la capture.

| Capture | Requête | Résultat observé |
| --- | --- | --- |
| [01 · Lecture anonyme](screenshots/swagger-01-beneficiaires-anonyme-401.png) | `GET /queries/beneficiaries` sans JWT | **401** · authentification requise |
| [02 · Création refusée](screenshots/swagger-02-beneficiaire-viewer-403.png) | `POST /commands/beneficiaries` avec `VIEWER` | **403** · rôle insuffisant |
| [03 · Création du bénéficiaire](screenshots/swagger-03-beneficiaire-operator-201.png) | `POST /commands/beneficiaries` avec `OPERATOR` | **201** · identifiant et en-tête `Location` |
| [04 · Lecture du bénéficiaire](screenshots/swagger-04-beneficiaire-viewer-200.png) | `GET /queries/beneficiaries/{id}` avec `VIEWER` | **200** · données du bénéficiaire créé |
| [05 · Création du virement](screenshots/swagger-05-virement-operator-201.png) | `POST /commands/transfers` avec `OPERATOR` | **201** · identifiant et en-tête `Location` |
| [06 · Lecture du virement](screenshots/swagger-06-virement-viewer-200.png) | `GET /queries/transfers/{id}` avec `VIEWER` | **200** · virement fictif de 250 DH |
| [07 · Outils de l’assistant](screenshots/swagger-07-assistant-outils-mcp-200.png) | `GET /api/chat/tools` avec `VIEWER` | **200** · outils MCP de lecture des bénéficiaires et des virements |
| [08 · Assistant sans modèle](screenshots/swagger-08-assistant-sans-modele-403.png) | `POST /api/chat` avec `VIEWER` | **403** · le traitement d'erreur est bloqué en mode sécurisé quand le modèle est désactivé |
| [09 · Assistant avec modèle simulé](screenshots/swagger-09-assistant-modele-simule-200.png) | `POST /api/chat` avec `VIEWER` | **200** · réponse de test après un appel réel à l'outil MCP `list_beneficiaries` |

Les services métier utilisaient des bases H2 en mémoire et communiquaient avec l'assistant via MCP. Sur chacun de ces deux services, un appel à `/mcp` sans clé a aussi renvoyé **401**.

Pour le scénario 09, le service assistant a envoyé ses requêtes à un serveur local simulant le protocole OpenAI sur le port 18085. La réponse du modèle est simulée. L'assistant a réellement appelé le service bénéficiaire via MCP et reçu la liste vide de cette base de test. Aucun appel à OpenAI n'a été effectué. L'interface Swagger de cette instance utilisait le port 18084.

Pour le scénario 08, le test du contrôleur attend **503** lorsque le modèle est désactivé. En mode sécurisé, les traces montrent que la requête est autorisée, puis que le traitement interne vers `/error` est bloqué. Le client reçoit **403** avec ou sans le profil Swagger.

## Rejouer les tests en local

Le projet utilise [springdoc 3.2.1](https://springdoc.org/index.html#what-is-the-compatibility-matrix-of-springdoc-openapi-with-spring-boot) avec Spring Boot 4.2.0. Le profil `swagger-local` écoute sur `127.0.0.1` et active l'interface ainsi que le document OpenAPI. Dans le mode sécurisé sans ce profil, les chemins Swagger sont refusés, y compris avec un JWT `OPERATOR`.

1. Préparer un Keycloak de démonstration et les rôles `VIEWER` et `OPERATOR` en suivant [l'étape 9](STEP-9-SECURITY.md).
2. Compiler depuis la racine avec `./mvnw verify`. Démarrer les trois JAR depuis un dossier de test vide avec `--spring.profiles.active=swagger-local`, `BANKING_SECURITY_ENABLED=true`, `SPRING_CLOUD_CONFIG_ENABLED=false`, `EUREKA_CLIENT_ENABLED=false` et `AXON_SERVER_ENABLED=false`. Renseigner `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI` avec l'URL locale du realm et `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI` avec cette URL suivie de `/protocol/openid-connect/certs`. Fournir la même clé MCP temporaire d'au moins 32 caractères aux trois services via `MCP_SERVICE_KEY`. Pour des données éphémères, définir `BENEFICIARY_DB_URL=jdbc:h2:mem:swagger-beneficiaries` et `TRANSFER_DB_URL=jdbc:h2:mem:swagger-transfers`. Garder `AI_CHAT_PROVIDER=none` pour reproduire le scénario 08.
3. Ouvrir Swagger UI directement sur chaque service. Les liens ci-dessous utilisent les ports des captures. Pour les reprendre, définir `--server.port` pour chaque JAR et utiliser les mêmes ports dans `BENEFICIARY_MCP_URL` et `TRANSFER_MCP_URL` côté assistant.

   | Service | Swagger UI | OpenAPI |
   | --- | --- | --- |
   | Bénéficiaires | [Interface](http://127.0.0.1:18081/swagger-ui.html) | [JSON](http://127.0.0.1:18081/v3/api-docs) |
   | Virements | [Interface](http://127.0.0.1:18082/swagger-ui.html) | [JSON](http://127.0.0.1:18082/v3/api-docs) |
   | Assistant | [Interface](http://127.0.0.1:18083/swagger-ui.html) | [JSON](http://127.0.0.1:18083/v3/api-docs) |

4. Avec un compte de démonstration, se connecter au frontend sécurisé. Dans l'onglet Réseau des outils de développement du navigateur, relever le champ `access_token` de la réponse du point de terminaison Keycloak `/token`. Dans **Authorize**, coller uniquement le jeton. Swagger ajoute le préfixe `Bearer`. Pour rejouer le **401**, se déconnecter du schéma Bearer dans Swagger.
5. Rejouer les scénarios 01 à 08 dans l'ordre du tableau. Utiliser l'identifiant du bénéficiaire créé comme `beneficiaryId` pour le virement. Avant de partager une capture, masquer le jeton dans le bloc cURL.

`mvn verify` a terminé avec **31 tests réussis** et aucun échec. Le test d'intégration MCP conditionnel a été exécuté séparément avec `RUN_LIVE_MCP_TEST=true` et a réussi contre les deux services métier en mode sécurisé.
