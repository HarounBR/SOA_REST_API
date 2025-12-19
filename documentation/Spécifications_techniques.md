# Spécifications techniques — projet-soa-universite

## 1. Spécifications des APIs

### 1.1 Auth Service (REST — Node.js, MongoDB)

* `POST /auth/register` — inscription
* `POST /auth/login` — connexion
* `POST /auth/refresh` — rafraîchissement de token
* `GET /auth/me` — profil utilisateur via JWT

### 1.2 Student Service (REST — Node.js, MongoDB)

* CRUD complet: création, lecture, mise à jour, suppression
* Recherche/pagination

### 1.3 Course Service (SOAP — Spring Boot, MySQL)

* SOAP WSDL exposant : création, mise à jour, recherche, consultation par code

### 1.4 Note Service (REST — Node.js, MongoDB)

* Ajout de notes
* Calcul moyenne des étudiants
* Consultation par étudiant / par cours

---

## 2. Modèle de données

### 2.1 MongoDB (services REST)

**User**: `_id`, email, passwordHash, roles, createdAt
**Student**: `_id`, userId, nom, prenom, promotion, specialite, contacts
**Note**: `_id`, studentId, courseId, value, date, createdBy

### 2.2 MySQL (service SOAP)

**course** : id, code, titre, description, credits, enseignant_id, semestre

---

## 3. Sécurité

* HTTPS/TLS pour toutes les communications
* JWT pour authentification REST
* RBAC : rôles et permissions centralisés
* SOAP : TLS + WS-Security si nécessaire
* Rate limiting via API Gateway
* Validation stricte des entrées

---

## 4. Interopérabilité

* REST (JSON) ↔ SOAP (XML) via API Gateway
* OpenAPI (REST) et WSDL (SOAP)
* Versioning (`/api/v1/...`)
* Adaptateurs dans la gateway si transformation nécessaire

---

## 5. Déploiement et conteneurisation

* Dockerfile pour chaque service

* `docker-compose.yml` pour orchestrer : MongoDB, MySQL, services, gateway

* Gestion des variables d'environnement sécurisées

---

##

---

##

