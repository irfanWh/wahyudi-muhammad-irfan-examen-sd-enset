# Beneficiary Service — CQRS + Event Sourcing (Étape 3)

Service de gestion des bénéficiaires de l'examen ENSET.

## Technologies

Java 21, Spring Boot 4.2.0, Axon Framework 4.13, Spring Data JPA, H2 et Maven.

## Démarrer localement

Depuis la racine du repository :

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
cd beneficiary-service
mkdir -p data
../mvnw spring-boot:run
```

Port par défaut : **8081**. La base H2 fichier `./data/beneficiaries` contient temporairement les événements Axon et la projection JPA (elle est ignorée par Git). Le mode local utilise `axon.axonserver.enabled=false` : cette étape **n'a pas encore connecté le service à Axon Server**. Quand le serveur externe sera prêt, activer `AXON_SERVER_ENABLED=true` et définir `AXON_SERVER_ADDRESS`. Un basculement d'Event Store nécessite une stratégie de migration de l'historique si on souhaite garder les anciens événements.

## API

### Créer (Command Side)

```http
POST http://localhost:8081/commands/beneficiaries
Content-Type: application/json

{
  "firstName": "Ahmed",
  "lastName": "Alami",
  "rib": "123456789012345678901234",
  "personType": "PHYSICAL"
}
```

Réponse **201 Created** avec `{"id":"<uuid>"}` et en-tête `Location: /queries/beneficiaries/<uuid>`.

### Consulter (Query Side)

```http
GET http://localhost:8081/queries/beneficiaries
GET http://localhost:8081/queries/beneficiaries/<uuid>
```

Le GET par identifiant retourne **404** pour une projection absente.

### Règles

- Identifiant généré par le serveur; prénom, nom et type obligatoires.
- Type de personne : `PHYSICAL` ou `LEGAL`.
- Vérification simulée du RIB par une **méthode privée dans l'agrégat** : exactement 24 chiffres (format pédagogique uniquement, ne constitue pas une validation bancaire).
- Toute commande rejetée ne produit aucun événement métier.
- `BeneficiaryAggregate` reçoit `CreateBeneficiaryCommand`, applique `BeneficiaryCreatedEvent`, puis se reconstruit avec `@EventSourcingHandler`.
- Le `@EventHandler` met à jour la projection `Beneficiary` via un dépôt JPA; la lecture peut être temporairement en retard sur la commande.

## Tests

Depuis la racine du repository :

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
./mvnw -pl beneficiary-service -am test
```

Les tests vérifient création REST, conservation et relecture de l'événement, projections, rejet des RIB invalides et des champs vides, validation **directe de l'agrégat** et réponse 404.

## Étapes ultérieures

Ne pas implémenter dans cette étape : virements, MCP, Gateway, Eureka, Config Server, frontend et pipeline CI/CD.
