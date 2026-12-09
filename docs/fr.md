# TimeTree

Affiche vos calendriers familiaux partagés TimeTree (lecture seule) dans la vue calendrier de Gladys, et les met à disposition des scènes et de l'assistant.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **TimeTree** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Dans le bloc **Mes calendriers** de la page de l'intégration, chaque utilisateur saisit l'e-mail et le mot de passe de son compte TimeTree puis clique sur **Activer** (l'activation vaut consentement). Utilisez la connexion par e-mail de TimeTree : un compte créé avec Google, Apple ou LINE doit d'abord avoir un mot de passe défini dans TimeTree. Le réglage global **Intervalle de synchronisation** vaut 15 minutes par défaut (5 minutes minimum). Choisissez ensuite les calendriers à synchroniser et ceux à partager avec le foyer.

## Limites

TimeTree n'a plus d'API publique : l'intégration utilise les points d'accès privés de l'application web, qui peuvent changer sans préavis. La synchronisation est à sens unique (TimeTree vers Gladys) et couvre du mois dernier à 12 mois à venir. Les événements récurrents n'apparaissent que par leur première occurrence. Le service est uniquement dans le cloud, disponible dans le monde entier. Pas de déclencheurs, d'actions de scène ni de widgets : Gladys n'en propose pas pour les intégrations de calendrier.
