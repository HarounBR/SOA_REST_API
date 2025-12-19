# Cahier des Charges - Système SOA Universitaire

## 1. Introduction

### 1.1 Contexte
L'université souhaite moderniser son système d'information en adoptant une architecture orientée services (SOA). L'objectif est de remplacer le système monolithique actuel par des services indépendants, interopérables et évolutifs.

### 1.2 Objectifs
- Découpler les fonctionnalités en services autonomes
- Améliorer la maintenabilité et l'évolutivité
- Faciliter l'intégration avec d'autres systèmes
- Améliorer les performances grâce à la scalabilité horizontale
- Offrir une meilleure expérience utilisateur

### 1.3 Durée du Projet
**Période :** 13 jours maximum  
**Date de début :** [Date de début]  
**Date de fin prévue :** [Date de fin]

## 2. Portée du Projet

### 2.1 Fonctionnalités Incluses
✅ **Service d'Authentification**
- Gestion des utilisateurs (étudiants, enseignants, administrateurs)
- Authentification par JWT
- Gestion des rôles et permissions

✅ **Service des Étudiants**
- CRUD complet des étudiants
- Recherche et filtrage

✅ **Service des Cours**
- Gestion des matières et emplois du temps
- Attribution des enseignants
- Contrat SOAP pour l'interopérabilité

✅ **Service des Notes**
- Saisie et consultation des notes
- Calcul automatique des moyennes
- Historique des évaluations

✅ **API Gateway**
- Point d'entrée unique
- Routage intelligent
- Sécurité centralisée

### 2.2 Fonctionnalités Exclues
❌ Système de réservation de salles
❌ Gestion des ressources matérielles
❌ Plateforme d'apprentissage en ligne
❌ Système de paiement en ligne
❌ Export des données (CSV/JSON)

## 3. Parties Prenantes

| Rôle | Responsabilités | Intérêts |
|------|----------------|----------|
| **Étudiants** | Consulter notes, emploi du temps | Accès rapide, interface simple |
| **Enseignants** | Saisir notes, consulter emploi | Outils efficaces, fiabilité |
| **Administration** | Gérer données, générer rapports | Cohérence données, sécurité |

## 4. Exigences Fonctionnelles

### 4.1 Service d'Authentification (EF-01)
- **EF-01.1** : Inscription avec validation par email
- **EF-01.2** : Connexion sécurisée avec JWT
- **EF-01.3** : Gestion des rôles (Étudiant, Enseignant, Admin)
- **EF-01.4** : Rafraîchissement de token
- **EF-01.5** : Réinitialisation de mot de passe

### 4.2 Service des Étudiants (EF-02)
- **EF-02.1** : Création/modification/suppression d'étudiants
- **EF-02.2** : Consultation par ID, nom, promotion
- **EF-02.3** : Historique des modifications

### 4.3 Service des Cours (EF-03)
- **EF-03.1** : Gestion des matières (création, modification)
- **EF-03.2** : Planification des emplois du temps
- **EF-03.3** : Attribution des enseignants
- **EF-03.4** : Consultation SOAP et REST

### 4.4 Service des Notes (EF-04)
- **EF-04.1** : Saisie des notes par matière
- **EF-04.2** : Calcul automatique des moyennes
- **EF-04.3** : Consultation par étudiant/matière
- **EF-04.4** : Génération de bulletins

### 4.5 API Gateway (EF-05)
- **EF-05.1** : Routage vers les bons services
- **EF-05.2** : Authentification centralisée
- **EF-05.3** : Rate limiting
- **EF-05.4** : Logging des requêtes

## 5. Exigences Non Fonctionnelles

### 5.1 Performances (ENF-01)
- **ENF-01.1** : Temps de réponse < 500ms pour 95% des requêtes
- **ENF-01.2** : Support de 1000 utilisateurs simultanés
- **ENF-01.3** : Disponibilité de 99.5%

### 5.2 Sécurité (ENF-02)
- **ENF-02.1** : Authentification JWT avec expiration
- **ENF-02.2** : Chiffrement HTTPS obligatoire
- **ENF-02.3** : Validation des inputs
- **ENF-02.4** : Protection contre les injections
- **ENF-02.5** : Journalisation des accès

### 5.3 Maintenabilité (ENF-03)
- **ENF-03.1** : Code documenté et commenté
- **ENF-03.2** : Tests unitaires et d'intégration
- **ENF-03.3** : Configuration externalisée
- **ENF-03.4** : Monitoring des services

### 5.4 Interopérabilité (ENF-04)
- **ENF-04.1** : Support REST (JSON) et SOAP (XML)
- **ENF-04.2** : API versionnée (v1, v2)
- **ENF-04.3** : Documentation OpenAPI/WSDL
- **ENF-04.4** : Formats d'échange standardisés
