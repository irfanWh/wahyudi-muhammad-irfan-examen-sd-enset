# Transfer Service — CQRS et Event Sourcing (Étape 4)

Gestion des virements de l'examen ENSET (POC). Le service est autonome : Java 21,
Spring Boot 4.2.0, Axon Framework 4.13, Spring Data JPA et H2.

## Démarrage local

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
cd transfer-service
../mvnw spring-boot:run
```

Port par défaut : **8082**. La base locale H2 `transfer-service/data/transfers`
contient les événements Axon et la projection JPA. Elle n'est pas versionnée dans Git.
Le mode local utilise `axon.axonserver.enabled=false`. Le branchement réel vers Axon Server,
sans Docker dans cette étape, n'est pas encore testé. Une migration explicite de
l'historique sera nécessaire pour conserver les événements en changeant d'Event Store.

## API — Command Side

### Créer un virement

```http
POST http://localhost:8082/commands/transfers
Content-Type: application/json

{
  "beneficiaryId": "beneficiary-001",
  "sourceRib": "123456789012345678901234",
  "amount": 500.00,
  "description": "Virement de test",
  "type": "NORMAL"
}
```

Retour attendu : **201 Created**, `{"id":"<uuid>","status":"PENDING"}`.
Le champ `date` est fixé par le serveur à la création. `type` accepte `NORMAL` ou `INSTANT`.

### Changer le statut

```http
PATCH http://localhost:8082/commands/transfers/<uuid>/status
Content-Type: application/json

{"status": "EXECUTED"}
```

Retour attendu : **200 OK** avec l'identifiant et le statut demandé (la projection côté
lecture peut prendre un court délai pour être actualisée).

## API — Query Side

```http
GET http://localhost:8082/queries/transfers
GET http://localhost:8082/queries/transfers/<uuid>
GET http://localhost:8082/queries/transfers?status=PENDING
```

Le résultat contient id, beneficiaryId, sourceRib, amount, description, date, type, status.
La consultation d'un virement absent retourne 404.

## Règles métier

- Création seulement si `amount > 100.00 DH` (100.00 rejeté ; 100.01 accepté).
- Solde du compte source >= montant demandé. Une **méthode privée**
  `hasSufficientBalance()` simule la réponse d'un service bancaire REST.
- Le solde simulé est fixé à **10 000 DH**, sans réservation ni débit réel :
  il n'est pas mutualisé entre virements. **Il ne faut pas utiliser ce POC pour
  des paiements réels**.
- Le `sourceRib` doit contenir 24 chiffres pour la démonstration (contrôle de format
  uniquement, pas une validation bancaire). Le `beneficiaryId` reste une référence
  logique interservices; aucune consultation de beneficiary-service n'est encore effectuée.
- Identifiant UUID généré côté serveur et date d'émission générée côté serveur.
- Description et type obligatoires ; deux décimales maximum sur le montant.

### Machine à états (politique métier du POC)

| Depuis | Vers | Résultat |
|---|---|---|
| Création | PENDING | autorisé |
| PENDING | EXECUTED | autorisé |
| PENDING | REJECTED | autorisé |
| PENDING | CANCELED | autorisé |
| PENDING | PENDING | refusé |
| EXECUTED / REJECTED / CANCELED | Tout statut | refusé |

Les refus lèvent une erreur de validation métier et **ne créent aucun événement
d'évolution**.

## Modèle CQRS et Event Sourcing

- `CreateTransferCommand` et `UpdateTransferStatusCommand` -> `TransferAggregate`
  via `CommandGateway`.
- `@CommandHandler` vérifie les règles métier, et `AggregateLifecycle.apply(...)`
  ajoute `TransferCreatedEvent` ou `TransferStatusUpdatedEvent` à l'Event Store.
- `@EventSourcingHandler` reconstruit l'état complet de l'agrégat depuis ses événements.
- `TransferProjector` avec `@EventHandler` matérialise les événements dans la
  table JPA `bank_transfers`.
- `@QueryHandler` et `QueryGateway` permettent les consultations de la projection.
  La projection est asynchrone : cohérence à terme.

## Exécuter les tests

```bash
cd ~/IdeaProjects/wahyudi-muhammad-irfan-examen-sd-enset
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
./mvnw -pl transfer-service -am test
./mvnw test
```

Les tests couvrent les commandes REST, la consultation, les critères de montant et de solde,
les transitions autorisées/interdites, la vérification des événements conservés et les
appels directs au CommandGateway (validation métier non contournable par le REST).

## Hors périmètre de cette étape

Axon Server partagé entre les services, Eureka, Gateway, Config Server, frontend,
MCP, sécurité et CI/CD seront abordés dans les étapes suivantes.
