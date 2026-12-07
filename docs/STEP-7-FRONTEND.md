# Étape 7 — Frontend React et expérience utilisateur

## Correspondance avec le sujet ENSET

La question 7 demande de développer un frontend **React ou Angular** et de l'intégrer aux services backend via **Spring Cloud Gateway**. Le choix est **React 19 + Vite 7**.

Les quatre écrans s'appuient sur les endpoints réellement implémentés :

| Écran / action | Méthode | Endpoint via Gateway |
|---|---|---|
| Liste des bénéficiaires | GET | `/queries/beneficiaries` |
| Créer un bénéficiaire | POST | `/commands/beneficiaries` |
| Liste des virements | GET | `/queries/transfers` |
| Créer un virement | POST | `/commands/transfers` |
| Changer le statut | PATCH | `/commands/transfers/{id}/status` |
| Consulter les outils MCP | GET | `/api/chat/tools` |
| Interroger le chatbot | POST | `/api/chat` |

## Design et UX

Nom de marque fictive : **Nova Banking**. Interface responsive, palette marine / lilas / menthe, typos Manrope et DM Sans, barre latérale et topbar, cartes de synthèse, états vides, squelettes de chargement, toasts, formulaires accessibles et menus tactiles.

Principes appliqués :
1. Afficher les **vraies données backend**, jamais de faux solde/historique.
2. Les informations sensibles comme les RIB sont masquées dans les listes.
3. Les formulaires rendent visibles les contraintes (24 chiffres, montant >100 DH et <=10 000 DH, 2 décimales).
4. Les mises à jour CQRS ne sont pas supposées synchrones : après une commande, le frontend attend la projection avant de recharger.
5. Les statuts finaux ne proposent pas de nouvelle transition.
6. Le chatbot est explicitement **en lecture seule**, et affiche une erreur si OpenAI manque.
7. Aucun accès direct aux ports 8081/8082/8083 depuis le navigateur : le proxy Vite relaye tout vers Gateway 8888.

## Validations effectuées

- `npm run build` : BUILD SUCCESS.
- `npm run test` : **11 tests réussis** (4 suites).
- Test navigateur Chrome **réel** via Playwright, avec backend local :
  - dashboard React connecté à Gateway ;
  - POST bénéficiaire et GET projection CQRS ;
  - POST virement de 150,50 DH et GET projection ;
  - PATCH statut PENDING → EXECUTED ;
  - découverte des cinq outils MCP ;
  - version mobile 390 px, menu utilisable et **aucun débordement horizontal** (scrollWidth=390, innerWidth=390) ;
  - aucune exception JavaScript côté navigateur.
- Captures réalisées avec **données fictives du test** : `docs/screenshots/step7-*.png`.

## Limites

La clé OpenAI n'a pas été fournie à l'assistant de développement : le chat réel vers le LLM reste à tester après activation locale. L'application est une preuve de concept **non authentifiée**, sans contrôle d'accès ni transaction bancaire réelle. Les questions 8 (CI/CD, Docker) et 9 (sécurité) restent à traiter.

## Démarrer

Voir `frontend/README.md` et `docs/STEP-6-DISCOVERY-GATEWAY-CONFIG.md`.
