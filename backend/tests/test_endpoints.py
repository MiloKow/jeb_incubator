#!/usr/bin/env python3
"""
Script de test pour tous les endpoints de l'API JEB Incubator
"""

import requests
import json
import sys
from datetime import datetime, date

# Configuration de base
BASE_URL = "http://localhost:9000"
headers = {"Content-Type": "application/json"}

def print_separator(title):
    print(f"\n{'='*50}")
    print(f"🧪 {title}")
    print(f"{'='*50}")

def print_result(method, endpoint, status_code, response_data=None):
    status_emoji = "✅" if 200 <= status_code < 300 else "❌"
    print(f"{status_emoji} {method.upper()} {endpoint} - Status: {status_code}")
    if response_data and isinstance(response_data, dict):
        if 'message' in response_data:
            print(f"   Response: {response_data['message']}")
        elif 'id' in response_data:
            print(f"   Created/Updated ID: {response_data['id']}")
    elif response_data and isinstance(response_data, list) and len(response_data) > 0:
        print(f"   Found {len(response_data)} items")

def test_endpoint(method, endpoint, data=None, headers=None):
    """Test un endpoint et retourne la réponse"""
    url = f"{BASE_URL}{endpoint}"
    try:
        # Utiliser les headers par défaut si aucun n'est fourni
        if headers is None:
            headers = {"Content-Type": "application/json"}
        
        if method.upper() == "GET":
            response = requests.get(url, headers=headers, timeout=10)
        elif method.upper() == "POST":
            if data and "Content-Type" in headers and headers["Content-Type"] == "application/x-www-form-urlencoded":
                response = requests.post(url, headers=headers, data=data, timeout=10)
            else:
                response = requests.post(url, headers=headers, json=data, timeout=10)
        elif method.upper() == "PUT":
            response = requests.put(url, headers=headers, json=data, timeout=10)
        elif method.upper() == "DELETE":
            response = requests.delete(url, headers=headers, timeout=10)
        
        response_data = None
        try:
            response_data = response.json()
        except (ValueError, requests.exceptions.JSONDecodeError):
            response_data = {"message": response.text}
        
        print_result(method, endpoint, response.status_code, response_data)
        return response.status_code, response_data
    except requests.exceptions.ConnectionError:
        print(f"❌ {method.upper()} {endpoint} - ERREUR: Connexion impossible")
        return None, None
    except Exception as e:
        print(f"❌ {method.upper()} {endpoint} - ERREUR: {str(e)}")
        return None, None

def test_api_root():
    print_separator("Test de l'API racine")
    test_endpoint("GET", "/")
    test_endpoint("GET", "/stats")

def test_users_crud():
    print_separator("Test CRUD Users")
    
    # GET tous les utilisateurs
    test_endpoint("GET", "/users?limit=3")
    
    # GET un utilisateur spécifique
    test_endpoint("GET", "/users/1")
    
    # POST - Créer un nouvel utilisateur
    new_user = {
        "email": f"test-user-{datetime.now().strftime('%H%M%S')}@test.com",
        "name": "Test User",
        "role": "visitor",
        "password_hash": "test_password_hash",
        "is_active": True
    }
    status, created_user = test_endpoint("POST", "/users", new_user)
    
    if status and 200 <= status < 300 and created_user:
        user_id = created_user.get('id')
        if user_id:
            # PUT - Modifier l'utilisateur créé
            update_data = {
                "name": "Test User Updated",
                "role": "investor"
            }
            test_endpoint("PUT", f"/users/{user_id}", update_data)
            
            # GET l'utilisateur modifié
            test_endpoint("GET", f"/users/{user_id}")
            
            # DELETE l'utilisateur créé
            test_endpoint("DELETE", f"/users/{user_id}")

def test_startups_crud():
    print_separator("Test CRUD Startups")
    
    # GET toutes les startups
    test_endpoint("GET", "/startups?limit=3")
    
    # GET une startup spécifique
    test_endpoint("GET", "/startups/1")
    
    # POST - Créer une nouvelle startup
    new_startup = {
        "name": f"Test Startup {datetime.now().strftime('%H%M%S')}",
        "email": f"test-startup-{datetime.now().strftime('%H%M%S')}@test.com",
        "description": "Une startup de test",
        "sector": "Technology",
        "maturity": "Seed",
        "is_featured": False
    }
    status, created_startup = test_endpoint("POST", "/startups", new_startup)
    
    if status and 200 <= status < 300 and created_startup:
        startup_id = created_startup.get('id')
        if startup_id:
            # PUT - Modifier la startup créée
            update_data = {
                "description": "Startup de test mise à jour",
                "is_featured": True
            }
            test_endpoint("PUT", f"/startups/{startup_id}", update_data)
            
            # GET la startup modifiée
            test_endpoint("GET", f"/startups/{startup_id}")
            
            # DELETE la startup créée
            test_endpoint("DELETE", f"/startups/{startup_id}")

def test_investors_crud():
    print_separator("Test CRUD Investors")
    
    # GET tous les investisseurs
    test_endpoint("GET", "/investors?limit=3")
    
    # GET un investisseur spécifique
    test_endpoint("GET", "/investors/1")
    
    # POST - Créer un nouvel investisseur
    new_investor = {
        "name": f"Test Investor {datetime.now().strftime('%H%M%S')}",
        "email": f"test-investor-{datetime.now().strftime('%H%M%S')}@test.com",
        "description": "Un investisseur de test",
        "investor_type": "VC",
        "investment_focus": "Technology",
        "legal_status": "SAS"
    }
    status, created_investor = test_endpoint("POST", "/investors", new_investor)
    
    if status and 200 <= status < 300 and created_investor:
        investor_id = created_investor.get('id')
        if investor_id:
            # PUT - Modifier l'investisseur créé
            update_data = {
                "description": "Investisseur de test mis à jour",
                "investment_focus": "Fintech"
            }
            test_endpoint("PUT", f"/investors/{investor_id}", update_data)
            
            # GET l'investisseur modifié
            test_endpoint("GET", f"/investors/{investor_id}")
            
            # DELETE l'investisseur créé
            test_endpoint("DELETE", f"/investors/{investor_id}")

def test_news_crud():
    print_separator("Test CRUD News")
    
    # GET toutes les news
    test_endpoint("GET", "/news?limit=3")
    
    # GET une news spécifique
    test_endpoint("GET", "/news/1")
    
    # POST - Créer une nouvelle news
    new_news = {
        "title": f"Test News {datetime.now().strftime('%H:%M:%S')}",
        "description": "Une actualité de test",
        "news_date": date.today().isoformat(),
        "category": "Technology",
        "location": "Paris",
        "is_published": True,
        "view_count": 0
    }
    status, created_news = test_endpoint("POST", "/news", new_news)
    
    if status and 200 <= status < 300 and created_news:
        news_id = created_news.get('id')
        if news_id:
            # PUT - Modifier la news créée
            update_data = {
                "description": "Actualité de test mise à jour",
                "category": "Innovation"
            }
            test_endpoint("PUT", f"/news/{news_id}", update_data)
            
            # GET la news modifiée
            test_endpoint("GET", f"/news/{news_id}")
            
            # DELETE la news créée
            test_endpoint("DELETE", f"/news/{news_id}")

def test_events_crud():
    print_separator("Test CRUD Events")
    
    # GET tous les événements
    test_endpoint("GET", "/events?limit=3")
    
    # GET un événement spécifique
    test_endpoint("GET", "/events/1")
    
    # POST - Créer un nouvel événement
    new_event = {
        "name": f"Test Event {datetime.now().strftime('%H:%M:%S')}",
        "description": "Un événement de test",
        "start_date": "2025-12-01T10:00:00",
        "end_date": "2025-12-01T18:00:00",
        "location": "Paris",
        "event_type": "Conference",
        "target_audience": "Startups",
        "max_participants": 100,
        "registration_required": True,
        "is_published": True
    }
    status, created_event = test_endpoint("POST", "/events", new_event)
    
    if status and 200 <= status < 300 and created_event:
        event_id = created_event.get('id')
        if event_id:
            # PUT - Modifier l'événement créé
            update_data = {
                "description": "Événement de test mis à jour",
                "max_participants": 150
            }
            test_endpoint("PUT", f"/events/{event_id}", update_data)
            
            # GET l'événement modifié
            test_endpoint("GET", f"/events/{event_id}")
            
            # DELETE l'événement créé
            test_endpoint("DELETE", f"/events/{event_id}")

def test_chat_endpoints():
    print_separator("Test des endpoints de chat")
    
    # Créer des utilisateurs de test pour l'authentification
    print("🔐 Création des utilisateurs de test...")
    
    # Créer un utilisateur startup
    startup_user_data = {
        "email": f"test-startup-{datetime.now().strftime('%H%M%S')}@test.com",
        "name": "Test Startup User",
        "password": "testpassword123",
        "role": "startup",
        "is_active": True
    }
    status, startup_user = test_endpoint("POST", "/register", startup_user_data)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la création de l'utilisateur startup")
        return
    
    # Créer un utilisateur investisseur
    investor_user_data = {
        "email": f"test-investor-{datetime.now().strftime('%H%M%S')}@test.com",
        "name": "Test Investor User",
        "password": "testpassword123",
        "role": "investor",
        "is_active": True
    }
    status, investor_user = test_endpoint("POST", "/register", investor_user_data)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la création de l'utilisateur investisseur")
        return
    
    # Authentifier les utilisateurs
    print("🔑 Authentification des utilisateurs...")
    
    # Authentifier l'utilisateur startup
    auth_data = {"username": startup_user_data["email"], "password": startup_user_data["password"]}
    status, auth_response = test_endpoint("POST", "/login", auth_data, 
                                        headers={"Content-Type": "application/x-www-form-urlencoded"})
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de l'authentification de l'utilisateur startup")
        return
    
    startup_token = auth_response.get("access_token")
    if not startup_token:
        print("❌ Token d'authentification startup non trouvé")
        return
    
    # Authentifier l'utilisateur investisseur
    auth_data = {"username": investor_user_data["email"], "password": investor_user_data["password"]}
    status, auth_response = test_endpoint("POST", "/login", auth_data, 
                                        headers={"Content-Type": "application/x-www-form-urlencoded"})
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de l'authentification de l'utilisateur investisseur")
        return
    
    investor_token = auth_response.get("access_token")
    if not investor_token:
        print("❌ Token d'authentification investisseur non trouvé")
        return
    
    print("✅ Utilisateurs authentifiés avec succès")
    
    # Créer des entités (startup et investisseur)
    print("🏢 Création des entités...")
    
    # Créer une startup
    startup_data = {
        "name": f"Test Startup {datetime.now().strftime('%H%M%S')}",
        "email": f"test-startup-{datetime.now().strftime('%H%M%S')}@startup.com",
        "description": "Startup de test pour les tests de chat",
        "sector": "Technology",
        "maturity": "Seed"
    }
    auth_headers = {"Content-Type": "application/json", "Authorization": f"Bearer {startup_token}"}
    status, startup = test_endpoint("POST", "/startups", startup_data, headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la création de la startup")
        return
    
    # Créer un investisseur
    investor_data = {
        "name": f"Test Investor {datetime.now().strftime('%H%M%S')}",
        "email": f"test-investor-{datetime.now().strftime('%H%M%S')}@investor.com",
        "description": "Investisseur de test pour les tests de chat",
        "investor_type": "VC",
        "investment_focus": "Technology"
    }
    auth_headers = {"Content-Type": "application/json", "Authorization": f"Bearer {investor_token}"}
    status, investor = test_endpoint("POST", "/investors", investor_data, headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la création de l'investisseur")
        return
    
    print("✅ Entités créées avec succès")
    
    # Mettre à jour les utilisateurs avec les IDs des entités
    print("🔗 Association des utilisateurs avec leurs entités...")
    
    # Mettre à jour l'utilisateur startup
    update_data = {"founder_id": startup["id"]}
    auth_headers = {"Content-Type": "application/json", "Authorization": f"Bearer {startup_token}"}
    status, updated_user = test_endpoint("PUT", f"/users/{startup_user['id']}", update_data, auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la mise à jour de l'utilisateur startup")
        return
    
    # Mettre à jour l'utilisateur investisseur
    update_data = {"investor_id": investor["id"]}
    auth_headers = {"Content-Type": "application/json", "Authorization": f"Bearer {investor_token}"}
    status, updated_user = test_endpoint("PUT", f"/users/{investor_user['id']}", update_data, auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la mise à jour de l'utilisateur investisseur")
        return
    
    print("✅ Utilisateurs associés à leurs entités")
    
    # Maintenant tester les endpoints de chat avec authentification
    print("💬 Test des endpoints de chat avec authentification...")
    
    # Test de création de conversation
    conversation_data = {
        "startup_id": startup["id"],
        "investor_id": investor["id"],
        "subject": "Test de conversation"
    }
    auth_headers = {"Content-Type": "application/json", "Authorization": f"Bearer {startup_token}"}
    status, conversation = test_endpoint("POST", "/conversations", conversation_data, headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la création de la conversation")
        return
    
    print("✅ Conversation créée avec succès")
    
    # Test de récupération des conversations
    auth_headers = {"Authorization": f"Bearer {startup_token}"}
    status, conversations = test_endpoint("GET", "/conversations", headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la récupération des conversations")
        return
    
    print("✅ Conversations récupérées avec succès")
    
    # Test d'envoi de message
    message_data = {
        "conversation_id": conversation["id"],
        "content": "Message de test",
        "message_type": "text"
    }
    auth_headers = {"Content-Type": "application/json", "Authorization": f"Bearer {startup_token}"}
    status, message = test_endpoint("POST", f"/conversations/{conversation['id']}/messages", message_data, headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de l'envoi du message")
        return
    
    print("✅ Message envoyé avec succès")
    
    # Test de récupération d'une conversation avec ses messages
    auth_headers = {"Authorization": f"Bearer {startup_token}"}
    status, conversation_detail = test_endpoint("GET", f"/conversations/{conversation['id']}", headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec de la récupération de la conversation")
        return
    
    print("✅ Conversation avec messages récupérée avec succès")
    
    # Test de marquage de message comme lu
    auth_headers = {"Authorization": f"Bearer {investor_token}"}
    status, read_response = test_endpoint("PUT", f"/conversations/{conversation['id']}/messages/{message['id']}/read", headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec du marquage du message comme lu")
        return
    
    print("✅ Message marqué comme lu avec succès")
    
    # Test de marquage de tous les messages comme lus
    auth_headers = {"Authorization": f"Bearer {investor_token}"}
    status, read_all_response = test_endpoint("PUT", f"/conversations/{conversation['id']}/read-all", headers=auth_headers)
    
    if not (status and 200 <= status < 300):
        print("❌ Échec du marquage de tous les messages comme lus")
        return
    
    print("✅ Tous les messages marqués comme lus avec succès")
    
    # Test d'accès non autorisé (sans token)
    print("🔒 Test d'accès non autorisé...")
    test_endpoint("GET", "/conversations")  # Devrait échouer avec 401
    
    print("✅ Tests des endpoints de chat terminés avec succès!")

def test_error_cases():
    print_separator("Test des cas d'erreur")
    
    # Test des endpoints inexistants
    test_endpoint("GET", "/users/99999")  # Utilisateur inexistant
    test_endpoint("GET", "/startups/99999")  # Startup inexistante
    test_endpoint("GET", "/nonexistent")  # Endpoint inexistant
    
    # Test avec des données invalides
    invalid_user = {
        "email": "invalid-email",  # Email invalide
        "name": "",  # Nom vide
        "role": "invalid_role",  # Rôle invalide
        "password_hash": "test"
    }
    test_endpoint("POST", "/users", invalid_user)

def main():
    print(f"""
🚀 Test des endpoints de l'API JEB Incubator
🌐 URL de base: {BASE_URL}
⏰ Démarré à: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
""")
    
    # Test de connexion
    try:
        response = requests.get(f"{BASE_URL}/", timeout=10)
        if response.status_code != 200:
            print("❌ Impossible de se connecter à l'API")
            sys.exit(1)
    except Exception as e:
        print("❌ L'API n'est pas accessible. Assurez-vous que le serveur est démarré.")
        sys.exit(1)
    
    # Exécution des tests
    test_api_root()
    test_users_crud()
    test_startups_crud()
    test_investors_crud()
    test_news_crud()
    test_events_crud()
    test_chat_endpoints()
    test_error_cases()
    
    print_separator("Tests terminés")
    print("🎉 Tous les tests sont terminés !")
    print(f"⏰ Terminé à: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

if __name__ == "__main__":
    main()
