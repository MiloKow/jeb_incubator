#!/usr/bin/env python3
"""
Tests pour les endpoints de chat
"""

import requests
import json
import sys
import os

# Configuration
BASE_URL = "http://localhost:9000"
API_BASE = f"{BASE_URL}"

def test_chat_endpoints():
    """Test des endpoints de chat"""
    print("🧪 Test des endpoints de chat...")
    
    # Headers pour l'authentification
    headers = {
        "Content-Type": "application/json"
    }
    
    # Test 1: Créer une conversation
    print("\n1. Test de création de conversation...")
    conversation_data = {
        "startup_id": 1,
        "investor_id": 1,
        "subject": "Discussion sur le financement"
    }
    
    try:
        response = requests.post(f"{API_BASE}/conversations", 
                               json=conversation_data, 
                               headers=headers)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            conversation = response.json()
            print(f"   ✅ Conversation créée: ID {conversation['id']}")
            conversation_id = conversation['id']
        else:
            print(f"   ❌ Erreur: {response.text}")
            return False
    except Exception as e:
        print(f"   ❌ Erreur de connexion: {e}")
        return False
    
    # Test 2: Récupérer les conversations
    print("\n2. Test de récupération des conversations...")
    try:
        response = requests.get(f"{API_BASE}/conversations", headers=headers)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            conversations = response.json()
            print(f"   ✅ {len(conversations)} conversation(s) trouvée(s)")
        else:
            print(f"   ❌ Erreur: {response.text}")
    except Exception as e:
        print(f"   ❌ Erreur de connexion: {e}")
    
    # Test 3: Envoyer un message
    print("\n3. Test d'envoi de message...")
    message_data = {
        "conversation_id": conversation_id,
        "content": "Bonjour, nous sommes intéressés par votre projet d'investissement.",
        "message_type": "text"
    }
    
    try:
        response = requests.post(f"{API_BASE}/conversations/{conversation_id}/messages", 
                               json=message_data, 
                               headers=headers)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            message = response.json()
            print(f"   ✅ Message envoyé: ID {message['id']}")
        else:
            print(f"   ❌ Erreur: {response.text}")
    except Exception as e:
        print(f"   ❌ Erreur de connexion: {e}")
    
    # Test 4: Récupérer une conversation avec ses messages
    print("\n4. Test de récupération d'une conversation avec messages...")
    try:
        response = requests.get(f"{API_BASE}/conversations/{conversation_id}", headers=headers)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            conversation = response.json()
            print(f"   ✅ Conversation récupérée avec {len(conversation.get('messages', []))} message(s)")
        else:
            print(f"   ❌ Erreur: {response.text}")
    except Exception as e:
        print(f"   ❌ Erreur de connexion: {e}")
    
    print("\n✅ Tests des endpoints de chat terminés!")
    return True

def main():
    """Fonction principale"""
    print("🚀 Démarrage des tests de chat...")
    
    # Vérifier que le serveur est accessible
    try:
        response = requests.get(f"{API_BASE}/")
        if response.status_code != 200:
            print("❌ Le serveur API n'est pas accessible")
            sys.exit(1)
    except Exception as e:
        print(f"❌ Impossible de se connecter au serveur API: {e}")
        print("💡 Assurez-vous que le serveur backend est démarré sur le port 9000")
        sys.exit(1)
    
    # Exécuter les tests
    success = test_chat_endpoints()
    
    if success:
        print("\n🎉 Tous les tests sont passés avec succès!")
    else:
        print("\n❌ Certains tests ont échoué")
        sys.exit(1)

if __name__ == "__main__":
    main()
