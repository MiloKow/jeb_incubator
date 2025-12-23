# API de Chat - Documentation

## Vue d'ensemble

Le système de chat permet la communication entre les startups et les investisseurs. Il est basé sur un modèle de conversations où chaque conversation lie une startup à un investisseur.

## Structure des données

### Conversation
- `id`: Identifiant unique de la conversation
- `startup_id`: ID de la startup
- `investor_id`: ID de l'investisseur
- `subject`: Sujet de la conversation (optionnel)
- `is_active`: Statut actif de la conversation
- `created_at`: Date de création
- `updated_at`: Date de dernière mise à jour

### Message de Chat
- `id`: Identifiant unique du message
- `conversation_id`: ID de la conversation
- `sender_id`: ID de l'expéditeur (utilisateur)
- `content`: Contenu du message
- `message_type`: Type de message (text, image, file, link)
- `is_read`: Statut de lecture
- `read_at`: Date de lecture
- `created_at`: Date de création

## Endpoints

### 1. Récupérer les conversations

**GET** `/conversations`

Récupère toutes les conversations de l'utilisateur connecté.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```json
[
  {
    "id": 1,
    "startup_id": 1,
    "investor_id": 1,
    "subject": "Discussion sur le financement",
    "is_active": true,
    "created_at": "2024-01-01T10:00:00Z",
    "updated_at": "2024-01-01T10:30:00Z",
    "startup_name": "Ma Startup",
    "investor_name": "Mon Investisseur",
    "last_message": "Bonjour, nous sommes intéressés...",
    "last_message_at": "2024-01-01T10:30:00Z",
    "unread_count": 2
  }
]
```

### 2. Créer une conversation

**POST** `/conversations`

Crée une nouvelle conversation entre une startup et un investisseur.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "startup_id": 1,
  "investor_id": 1,
  "subject": "Discussion sur le financement"
}
```

**Réponse:**
```json
{
  "id": 1,
  "startup_id": 1,
  "investor_id": 1,
  "subject": "Discussion sur le financement",
  "is_active": true,
  "created_at": "2024-01-01T10:00:00Z",
  "updated_at": "2024-01-01T10:00:00Z",
  "startup_name": "Ma Startup",
  "investor_name": "Mon Investisseur",
  "last_message": null,
  "last_message_at": null,
  "unread_count": 0
}
```

### 3. Récupérer une conversation avec ses messages

**GET** `/conversations/{conversation_id}`

Récupère une conversation spécifique avec tous ses messages.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```json
{
  "id": 1,
  "startup_id": 1,
  "investor_id": 1,
  "subject": "Discussion sur le financement",
  "is_active": true,
  "created_at": "2024-01-01T10:00:00Z",
  "updated_at": "2024-01-01T10:30:00Z",
  "startup_name": "Ma Startup",
  "investor_name": "Mon Investisseur",
  "last_message": null,
  "last_message_at": null,
  "unread_count": 0,
  "messages": [
    {
      "id": 1,
      "conversation_id": 1,
      "content": "Bonjour, nous sommes intéressés par votre projet.",
      "message_type": "text",
      "sender_id": 1,
      "is_read": false,
      "read_at": null,
      "created_at": "2024-01-01T10:00:00Z",
      "sender_name": "Jean Dupont",
      "sender_role": "startup"
    }
  ]
}
```

### 4. Envoyer un message

**POST** `/conversations/{conversation_id}/messages`

Envoie un message dans une conversation.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "conversation_id": 1,
  "content": "Bonjour, nous sommes intéressés par votre projet d'investissement.",
  "message_type": "text"
}
```

**Réponse:**
```json
{
  "id": 1,
  "conversation_id": 1,
  "content": "Bonjour, nous sommes intéressés par votre projet d'investissement.",
  "message_type": "text",
  "sender_id": 1,
  "is_read": false,
  "read_at": null,
  "created_at": "2024-01-01T10:00:00Z",
  "sender_name": "Jean Dupont",
  "sender_role": "startup"
}
```

### 5. Marquer un message comme lu

**PUT** `/conversations/{conversation_id}/messages/{message_id}/read`

Marque un message spécifique comme lu.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```json
{
  "message": "Message marqué comme lu"
}
```

### 6. Marquer tous les messages comme lus

**PUT** `/conversations/{conversation_id}/read-all`

Marque tous les messages d'une conversation comme lus.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse:**
```json
{
  "message": "Tous les messages ont été marqués comme lus"
}
```

## Codes d'erreur

- `400`: Requête invalide (conversation déjà existante, données manquantes)
- `403`: Accès non autorisé (utilisateur n'a pas accès à la conversation)
- `404`: Ressource non trouvée (conversation ou message introuvable)

## Authentification

Tous les endpoints nécessitent une authentification via un token Bearer dans l'en-tête Authorization.

## Rôles autorisés

- **startup**: Peut créer des conversations et envoyer des messages
- **investor**: Peut créer des conversations et envoyer des messages
- **admin**: Accès complet (à implémenter si nécessaire)

## Notes importantes

1. Une conversation ne peut exister qu'entre une startup et un investisseur spécifiques
2. Les utilisateurs ne peuvent accéder qu'aux conversations auxquelles ils participent
3. Les messages sont triés par date de création (plus ancien en premier)
4. Le système gère automatiquement les compteurs de messages non lus
5. Les conversations sont mises à jour automatiquement lors de l'envoi de nouveaux messages
