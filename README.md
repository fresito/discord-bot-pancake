# Discord Bot Pancake

Un bot Discord complet avec fonctionnalités anti-raid, modération et sécurité.

## Installation

1. Clonez le repository
2. Installez les dépendances : `npm install`
3. Créez un fichier `.env` avec votre token Discord :
   ```
   DISCORD_TOKEN=votre_token_bot_ici
   ```
4. Lancez le bot : `npm start`

## Configuration

Utilisez les commandes slash pour configurer le bot pour votre serveur :

- `/config log_channel` : Définir le canal de logs
- `/config welcome_channel` : Définir le canal de bienvenue
- `/config welcome_message` : Définir le message de bienvenue
- `/config auto_role` : Définir le rôle automatique
- `/config max_warns` : Nombre max d'avertissements
- `/config toggle_anti_raid` : Activer/désactiver l'anti-raid
- `/config toggle_anti_spam` : Activer/désactiver l'anti-spam
- `/config toggle_anti_nuke` : Activer/désactiver l'anti-nuke

## Commandes de modération

- `/warn @user [raison]` : Avertir un utilisateur
- `/mute @user durée [raison]` : Muter un utilisateur
- `/kick @user [raison]` : Expulser un utilisateur
- `/ban @user [raison]` : Bannir un utilisateur
- `/tempban @user durée [raison]` : Bannir temporairement

## Fonctionnalités

### Système de protection (anti-raid & sécurité)
- Anti-raid performant (détection de spam massif, flood, création massive de comptes)
- Anti-bot avec vérification automatique
- Anti-spam (messages, mentions, liens, emojis)
- Anti-nuke (protection contre suppression massive de salons/rôles)
- Protection contre abus de permissions
- Logs détaillés (messages supprimés, éditions, sanctions, entrées/sorties)

### Système de modération
- Commandes classiques : warn, mute, kick, ban, tempban
- Système d'avertissements avec base de données
- Sanctions automatiques après un certain nombre de warns
- Commandes accessibles selon les permissions

### Fonctionnalités générales
- Système de configuration simple (via commandes slash)
- Messages de bienvenue personnalisables
- Système de rôles automatiques
- Réponses automatiques configurables
- Bonne optimisation

## Hébergement

Recommandé : Hébergement stable avec Node.js support, base de données JSON sécurisée.

## Sécurité

- Code propre et structuré
- Protection contre exploit ou injection
- Base de données sécurisée
- Possibilité d'évolution future