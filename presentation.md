# Présentation du Projet : Système de Gestion Universitaire Distribué

## Objectifs du Projet

L'objectif principal de ce projet est de concevoir et de mettre en œuvre un système de gestion universitaire sous la forme d'une architecture orientée microservices. Ce système vise à gérer les entités clés telles que les utilisateurs, les étudiants, les cours et les notes. Le projet met un accent particulier sur la démonstration de diverses technologies de communication inter-services, la robustesse de la sécurité (authentification et autorisation), et la flexibilité dans le choix des bases de données. Il sert de preuve de concept pour une architecture distribuée, scalable et maintenable.

## Technologies et Protocoles d'API Utilisés

Ce projet intègre une variété de technologies et de protocoles pour démontrer une approche multitechnologique :

### Technologies Backend
*   **Node.js (avec Express.js)**: Utilisé pour les services d'authentification et de gestion des étudiants, offrant agilité et performance pour des APIs REST.
*   **Spring Boot (Java)**: Employé pour les services de gestion des cours et des notes, tirant parti de l'écosystème robuste de Spring pour les applications d'entreprise.

### Bases de Données
*   **MongoDB**: Base de données NoSQL utilisée par les services `auth-service` et `student-service` pour sa flexibilité de schéma, idéale pour les profils utilisateur et étudiant.
*   **MySQL**: Base de données relationnelle utilisée par les services `course-service` et `grade-service` pour sa fiabilité et sa gestion structurée des données de cours et de notes.

### Protocoles d'API
*   **REST (Representational State Transfer)**: Protocole standard et largement adopté, utilisé par l'API Gateway, `auth-service` et `student-service`, ainsi qu'une interface REST pour le `grade-service`.
*   **SOAP (Simple Object Access Protocol)**: Protocole basé sur XML, utilisé par le `course-service` pour démontrer la capacité à interagir avec des systèmes d'entreprise existants ou des exigences de contrat strictes.
*   **gRPC (Google Remote Procedure Call)**: Protocole haute performance basé sur Protobuf, utilisé comme API principale du `grade-service` pour une communication inter-services efficace et à faible latence.

### Orchestration et Sécurité
*   **Docker & Docker Compose**: Pour la conteneurisation et l'orchestration des différents microservices, garantissant un environnement de développement et de déploiement cohérent.
*   **JSON Web Tokens (JWT)**: Mécanisme d'authentification standard pour sécuriser les communications entre les services et avec le frontend.
*   **Contrôle d'Accès Basé sur les Rôles (RBAC)**: Implémenté à travers tous les services pour gérer les permissions des utilisateurs (par exemple, `admin`, `teacher`, `student`).
*   **Spring Cloud Gateway**: Sert de point d'entrée unique (API Gateway) pour toutes les requêtes externes, gérant le routage, la sécurité (CORS, réécriture d'URL) et l'équilibrage de charge vers les microservices.

## Explication Brève de l'Utilisation de Chaque Technologie et Communication Inter-Services

L'architecture est construite autour d'une **API Gateway** qui expose un point d'accès unifié. Toutes les requêtes des clients passent par cette gateway, qui est responsable de les router vers le microservice approprié.

1.  **`auth-service` (Node.js/MongoDB/REST):**
    *   **Rôle:** Gère l'inscription, la connexion et la gestion des tokens (access et refresh tokens).
    *   **Technologies:** Node.js, Express.js pour l'API REST, `bcrypt` pour le hachage des mots de passe, JWT pour la génération et la validation des tokens. MongoDB stocke les utilisateurs et leurs refresh tokens hachés.
    *   **Communication:** Interagit principalement avec l'API Gateway et le `student-service` pour l'enregistrement d'un nouvel étudiant.

2.  **`student-service` (Node.js/MongoDB/REST):**
    *   **Rôle:** Gère les informations des étudiants (profils).
    *   **Technologies:** Node.js, Express.js pour l'API REST. MongoDB stocke les données des étudiants.
    *   **Communication:** Lors de la création d'un étudiant, il appelle l'`auth-service` (via son nom de service Docker `http://auth-service:4000`) pour créer un compte utilisateur correspondant, démontrant la communication inter-services. Les requêtes sont sécurisées par JWT et RBAC (`admin` peut créer/modifier, `teacher` peut seulement consulter).

3.  **`course-service` (Spring Boot/MySQL/SOAP):**
    *   **Rôle:** Gère les informations des cours (titre, description, crédits).
    *   **Technologies:** Spring Boot, Spring Data JPA pour l'accès à MySQL. **Spring WS** est utilisé pour exposer une API SOAP basée sur un contrat XSD (paradigme Top-Down), générant des classes Java à partir de celui-ci. MySQL stocke les données des cours.
    *   **Communication:** Sécurisé par JWT et RBAC grâce à `@PreAuthorize` au niveau des méthodes, ce qui permet un contrôle d'accès fin même pour les appels SOAP. L'API Gateway route les requêtes vers ce service.

4.  **`grade-service` (Spring Boot/MySQL/gRPC + REST):**
    *   **Rôle:** Gère les notes des étudiants pour les cours, y compris le calcul des moyennes.
    *   **Technologies:** Spring Boot, Spring Data JPA pour l'accès à MySQL. **gRPC** est le protocole de communication principal, avec des définitions de service et de messages via Protobuf. Une interface **REST** est également exposée via `spring-boot-starter-web` pour une compatibilité plus large, agissant comme un "wrapper" ou une façade. MySQL stocke les données des notes.
    *   **Communication:** Les appels gRPC sont sécurisés via un `ServerInterceptor` qui valide les JWT et propage les informations utilisateur via le `Context` gRPC. L'autorisation est ensuite effectuée au niveau de l'implémentation du service. L'API Gateway route les requêtes vers les endpoints gRPC et REST de ce service.

## Workflow de Test Simple (Mis à Jour)

Ce workflow est conçu pour être testé avec des outils d'API comme Postman ou `curl`, qui permettent de gérer les headers d'authentification et d'envoyer différents types de requêtes (JSON, XML/SOAP).

#### 1. Démarrage de l'Infrastructure
- **Action :** Exécutez `docker-compose up --build -d` à la racine du projet.
- **Attendu :** Tous les conteneurs (services et bases de données) démarrent sans erreur.

---
### Scénario Nominal (Cas Passant)

#### 2. Création et Connexion de l'Administrateur
- **Action (Register) :** `POST /v1/auth/register` avec le corps `{ "email": "admin@example.com", "password": "password123", "roles": ["admin"] }`.
- **Attendu :** Réponse `201 Created`.
- **Action (Login) :** `POST /v1/auth/login` avec le corps `{ "email": "admin@example.com", "password": "password123" }`.
- **Attendu :** Réponse `200 OK` avec un `accessToken`. **Copiez ce token.**

#### 3. Création d'un Étudiant (Action protégée par rôle `admin`)
- **Action :** `POST /v1/students/createStudent` avec le header `Authorization: Bearer <accessToken_admin>` et le corps `{ "contacts": { "email": "student@example.com" }, "password": "studentpassword", "name": "Jean Dupont", "promotion": "2025" }`.
- **Attendu :** Réponse `201 Created` avec les détails de l'étudiant. **Notez l'ID de l'étudiant.**

#### 4. Ajout d'un Cours via SOAP (Action protégée par rôle `admin`)
- **Note :** L'ajout de cours se fait via une requête **SOAP**, démontrant l'intégration d'un protocole d'entreprise. Cela nécessite un client API capable d'envoyer des requêtes SOAP (comme Postman en mode "raw" avec le type `Content-Type: text/xml`).
- **Action :** `POST /v1/courses` avec le header `Authorization: Bearer <accessToken_admin>` et un corps XML SOAP :
  ```xml
  <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:cou="http://example.com/courseservice">
     <soapenv:Header/>
     <soapenv:Body>
        <cou:addCourseRequest>
           <cou:title>Introduction à SOA</cou:title>
           <cou:description>Cours sur les architectures orientées services.</cou:description>
           <cou:credits>5</cou:credits>
        </cou:addCourseRequest>
     </soapenv:Body>
  </soapenv:Envelope>
  ```
- **Attendu :** Réponse `200 OK` avec un corps XML contenant le cours créé. **Notez l'ID du cours.**

#### 5. Ajout d'une Note via REST (Action protégée par rôle `admin` ou `teacher`)
- **Action :** `POST /v1/grades` avec le header `Authorization: Bearer <accessToken_admin>` et le corps `{ "studentId": "<ID_étudiant>", "courseId": "<ID_cours>", "value": 16.5, "semester": "S1", "academicYear": "2024-2025" }`.
- **Attendu :** Réponse `201 Created` avec les détails de la note.

#### 6. Récupération des Notes de l'Étudiant
- **Action :** `GET /v1/grades/student/<ID_étudiant>` avec le header `Authorization: Bearer <accessToken_admin>`.
- **Attendu :** Réponse `200 OK` avec un objet JSON contenant la liste des notes et la moyenne de l'étudiant.


#### 7. Test d'Authentification (Accès sans Token)
- **Action :** `GET /v1/students/AllStudents` **sans** le header `Authorization`.
- **Attendu :** Erreur `401 Unauthorized` ou `403 Forbidden`, car l'endpoint est protégé et aucun token n'est fourni. Le message d'erreur de la gateway confirmera le problème d'authentification.

#### 8. Test d'Autorisation (Accès avec un Rôle Incorrect)
- **Action 1 (Connexion en tant qu'Étudiant) :**
  - `POST /v1/auth/login` avec le corps `{ "email": "student@example.com", "password": "studentpassword" }`.
  - **Attendu :** Réponse `200 OK` avec un `accessToken` pour l'étudiant. **Copiez ce token.**
- **Action 2 (Tentative d'Action non Autorisée) :**
  - Tenter de lister tous les étudiants (une action réservée aux `admin` et `teacher`).
  - `GET /v1/students/AllStudents` avec le header `Authorization: Bearer <accessToken_étudiant>`.
- **Attendu :** Erreur `403 Forbidden`. Le message d'erreur devrait indiquer une permission insuffisante, confirmant que le contrôle d'accès basé sur les rôles a fonctionné.