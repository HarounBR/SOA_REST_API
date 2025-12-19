# Manuel d’utilisation — projet-soa-universite

## 1. Introduction

Ce manuel décrit comment installer, lancer et utiliser la plateforme SOA Université. Il s’adresse aux développeurs, testeurs et encadrants souhaitant exécuter ou évaluer le projet.

---

## 2. Prérequis

* Docker & Docker Compose installés
* Port 8080 libre (API Gateway)
* Port 27017 libre (MongoDB)
* Port 3306 libre (MySQL)
* Accès Internet pour installation initiale des dépendances (optionnel si images existantes)

---

## 3. Installation du projet

### 3.1 Cloner le dépôt

```
git clone https://github.com/votre-repo/projet-soa-universite.git
cd projet-soa-universite
```

### 3.2 Structure générale

```
documentation/         → cahier des charges, specs, manuel
services/              → 4 services + API Gateway
docker/                → docker-compose + Dockerfiles
presentations/         → PPT + vidéo de démonstration
```

---

## 4. Lancement des services

### 4.1 Démarrer toute la plateforme

Depuis le dossier `docker/` :

```
docker-compose up --build
```

Les services suivants seront lancés automatiquement :

* Auth Service (REST)
* Student Service (REST)
* Course Service (SOAP)
* Note Service (REST)
* API Gateway (Spring Cloud)
* MongoDB
* MySQL

### 4.2 Arrêter la plateforme

```
docker-compose down
```

---

## 5. Utilisation de l’API Gateway

L’API Gateway centralise tous les points d’entrée.

### 5.1 URL générale

```
http://localhost:8080/api
```

### 5.2 Endpoints principaux

#### Authentification

* `POST /auth/register`
* `POST /auth/login`
* `GET /auth/me`

#### Étudiants

* `GET /students`
* `POST /students
* **PUT /students/{id}** : mettre à jour un étudiant existant
* **DELETE /students/{id}** : supprimer un étudiant`

#### Notes

* `GET /notes/student/{id}`
* `POST /notes`

#### Cours (SOAP via Gateway)

* `POST /courses` (transformé en XML automatiquement)

---

## 6. Scénario de test (workflow complet)

### Étape 1 — Créer un utilisateur

```
POST /auth/register
{
  "email": "test@univ.tn",
  "password": "123456"
}
```

### Étape 2 — Se connecter

Récupérer le token JWT.

### Étape 3 — Ajouter un étudiant

```
POST /students
Authorization: Bearer <token>
{
  "nom": "Ali",
  "prenom": "Med",
  "promotion": "2025"
}
```

### Étape 4 — Ajouter un cours (SOAP)

Envoi via Gateway — JSON → XML → SOAP automatiquement.

### Étape 5 — Attribuer une note

```
POST /notes
{
  "studentId": "...",
  "courseId": "...",
  "value": 16
}
```

---

## 7. Gestion des erreurs

* 401 : Token invalide ou absent
* 403 : Accès interdit (rôle non autorisé)
* 404 : Ressource non trouvée
* 500 : Erreur interne service ou Gateway

---

## 8. Conclusion

Ce manuel permet d’installer, exécuter et tester le projet SOA Université via l’API Gateway. Il peut être étendu pour inclure une documentation Postman ou une démonstration vidéo.

