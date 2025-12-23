#!/usr/bin/env python3
"""
Script de synchronisation des données de l'API JEB Incubator vers la base de données PostgreSQL
"""

import requests
import psycopg2
from psycopg2.extras import RealDictCursor
import json
import os
from datetime import datetime
import logging
from typing import Dict, List, Optional, Any, Union
import hashlib
import base64
import time

# Type alias for psycopg2 connection
from psycopg2.extensions import connection as Connection

# Configuration (via variables d'environnement)
JEB_API_URL = os.getenv('JEB_API_URL', 'https://api.jeb-incubator.com/')
JEB_API_KEY = os.getenv('JEB_API_KEY', '')

# Configuration de la base de données (basée sur docker-compose.yml)
# Utilise les variables d'environnement si disponibles, sinon valeurs par défaut
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': os.getenv('DB_PORT', '5431'),
    'database': os.getenv('DB_NAME', 'myapp'),
    'user': os.getenv('DB_USER', 'user'),
    'password': os.getenv('DB_PASSWORD', 'password')
}

# Configuration du logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('jeb_sync.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class JEBAPISync:
    def __init__(self, api_url: str, api_key: str, db_config: Dict[str, str]) -> None:
        self.api_url = api_url.rstrip('/')
        self.api_key = api_key
        self.db_config = db_config
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Group-Authorization': self.api_key
        })
        self.db_conn: Optional[Connection] = None
        self.last_request_time: float = 0.0
        self.min_request_interval = 0.5  # 500ms entre les requêtes

    def backup_database_to_json(self) -> Optional[str]:
        """Exporte le contenu des tables principales en JSON dans le dossier logs/.
        Retourne le chemin du fichier créé ou None si échec.
        """
        if self.db_conn is None:
            logger.warning("Impossible de sauvegarder: connexion DB absente")
            return None

        try:
            from psycopg2.extras import RealDictCursor
            with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
                # Tables à sauvegarder
                tables = [
                    'users', 'startups', 'founders', 'investors', 'news', 'events', 'opportunities'
                ]

                dump: Dict[str, Any] = {}
                for table in tables:
                    try:
                        cur.execute(f"SELECT * FROM {table}")
                        rows = cur.fetchall()
                        dump[table] = rows
                    except Exception as te:
                        logger.debug(f"Table ignorée ou inaccessible ({table}): {te}\n")

            # Toujours sauver dans backend/logs (à côté de ce fichier)
            backend_dir = os.path.dirname(__file__)
            logs_dir = os.path.join(backend_dir, 'logs')
            os.makedirs(logs_dir, exist_ok=True)

            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"db_backup_{timestamp}.json"
            file_path = os.path.join(logs_dir, filename)

            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(dump, f, ensure_ascii=False, indent=2, default=str)

            logger.info(f"Sauvegarde JSON créée: {file_path}")
            return file_path
        except Exception as e:
            logger.error(f"Échec de la sauvegarde JSON de la base: {e}")
            return None

    def connect_db(self) -> None:
        """Connexion à la base de données PostgreSQL"""
        try:
            self.db_conn = psycopg2.connect(
                host=self.db_config['host'],
                port=self.db_config['port'], 
                database=self.db_config['database'],
                user=self.db_config['user'],
                password=self.db_config['password']
            )
            self.db_conn.autocommit = False
            logger.info("Connexion à la base de données établie")
        except Exception as e:
            logger.error(f"Erreur de connexion à la base de données: {e}")
            raise
    
    def ensure_schema_exists(self) -> None:
        """Vérifie et crée le schéma de base de données si nécessaire"""
        logger.info("Vérification du schéma de base de données...")
        
        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
        
        try:
            with self.db_conn.cursor() as cur:
                # Vérifie si la table users existe
                cur.execute("""
                    SELECT EXISTS (
                        SELECT FROM information_schema.tables 
                        WHERE table_schema = 'public' 
                        AND table_name = 'users'
                    );
                """)
                
                result = cur.fetchone()
                if result is None:
                    raise RuntimeError("Failed to check table existence")
                table_exists = result[0]
                
                if not table_exists:
                    logger.info("Le schéma n'existe pas, création en cours...")
                    
                    # Lire et exécuter le fichier de schéma
                    import os
                    schema_file = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'db_jeb_postgresql.sql')
                    
                    if os.path.exists(schema_file):
                        with open(schema_file, 'r', encoding='utf-8') as f:
                            schema_sql = f.read()
                        
                        # Exécuter le schéma
                        cur.execute(schema_sql)
                        if self.db_conn is not None:
                            self.db_conn.commit()
                        logger.info("Schéma de base de données créé avec succès")
                    else:
                        logger.error(f"Fichier de schéma non trouvé: {schema_file}")
                        raise FileNotFoundError(f"Schema file not found: {schema_file}")
                else:
                    logger.info("Le schéma existe déjà")
                    
        except Exception as e:
            logger.error(f"Erreur lors de la vérification/création du schéma: {e}")
            if self.db_conn is not None:
                self.db_conn.rollback()
            raise

    def close_db(self) -> None:
        """Fermeture de la connexion à la base de données"""
        if self.db_conn:
            self.db_conn.close()
            logger.info("Connexion à la base de données fermée")

    def api_request(self, endpoint: str, method: str = 'GET', params: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """Effectue une requête vers l'API JEB avec rate limiting"""
        # Rate limiting
        current_time = time.time()
        time_since_last_request = current_time - self.last_request_time
        if time_since_last_request < self.min_request_interval:
            sleep_time = self.min_request_interval - time_since_last_request
            logger.debug(f"Rate limiting: attente de {sleep_time:.2f}s")
            time.sleep(sleep_time)
        
        # Ensure proper URL construction with forward slash
        if not self.api_url.endswith('/'):
            url = f"{self.api_url}/{endpoint.lstrip('/')}"
        else:
            url = f"{self.api_url}{endpoint.lstrip('/')}"
        
        try:
            self.last_request_time = time.time()
            response = self.session.request(method, url, params=params)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            logger.error(f"Erreur lors de la requête {method} {url}: {e}")
            return None

    def api_request_binary(self, endpoint: str, method: str = 'GET') -> Optional[Dict[str, Any]]:
        """Requête binaire (images). Retourne {'content': bytes, 'content_type': str}."""
        # Rate limiting
        current_time = time.time()
        time_since_last_request = current_time - self.last_request_time
        if time_since_last_request < self.min_request_interval:
            sleep_time = self.min_request_interval - time_since_last_request
            logger.debug(f"Rate limiting: attente de {sleep_time:.2f}s")
            time.sleep(sleep_time)
            
        if not self.api_url.endswith('/'):
            url = f"{self.api_url}/{endpoint.lstrip('/')}"
        else:
            url = f"{self.api_url}{endpoint.lstrip('/')}"
        try:
            self.last_request_time = time.time()
            resp = self.session.request(method, url, stream=True, timeout=20)
            resp.raise_for_status()
            return {
                'content': resp.content,
                'content_type': resp.headers.get('Content-Type', 'application/octet-stream')
            }
        except requests.exceptions.RequestException as e:
            logger.warning(f"Erreur binaire {method} {url}: {e}")
            return None

    def hash_password(self, password: str) -> str:
        """Hash un mot de passe (placeholder - en production, utiliser bcrypt)"""
        return hashlib.sha256(password.encode()).hexdigest()

    def _normalize_startup_status(self, raw: Optional[str]) -> Optional[str]:
        """Normalise la valeur de statut projet (fallbacks + casing).
        Retourne None si aucune information pertinente n'est trouvée.
        """
        if not raw:
            return None
        value = str(raw).strip()
        if not value:
            return None
        lowered = value.lower()
        # Map de quelques synonymes
        synonyms = {
            'planning': 'Planning',
            'idea': 'Planning',
            'planned': 'Planning',
            'in progress': 'In Progress',
            'progress': 'In Progress',
            'development': 'In Progress',
            'dev': 'In Progress',
            'on hold': 'On Hold',
            'paused': 'On Hold',
            'launched': 'Completed',
            'completed': 'Completed',
            'done': 'Completed',
        }
        return synonyms.get(lowered, value)

    def _extract_project_status(self, startup: Dict[str, Any]) -> Optional[str]:
        """Tente d'extraire le statut projet depuis différentes clés possibles de l'API."""
        candidates = [
            startup.get('project_status'),
            startup.get('status'),
            startup.get('projectStatus'),
            startup.get('stage'),
            startup.get('phase'),
        ]
        for raw in candidates:
            normalized = self._normalize_startup_status(raw)
            if normalized:
                return normalized
        return None

    def sync_users(self) -> None:
        """Synchronise les utilisateurs"""
        logger.info("Synchronisation des utilisateurs...")
        
        users_data = self.api_request('/users')
        if not users_data:
            logger.warning("Aucune donnée utilisateur récupérée")
            return

        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
            
        with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Handle direct list response or object with data field
            user_list = users_data if isinstance(users_data, list) else users_data.get('data', [])
            for user in user_list:
                try:
                    # Insertion ou mise à jour des utilisateurs
                    cur.execute("""
                        INSERT INTO users (email, name, password_hash, role, profile_image, is_active, created_at, updated_at)
                        VALUES (%(email)s, %(name)s, %(password_hash)s, %(role)s, %(profile_image)s, %(is_active)s, %(created_at)s, %(updated_at)s)
                        ON CONFLICT (email) DO UPDATE SET
                            name = EXCLUDED.name,
                            role = EXCLUDED.role,
                            profile_image = EXCLUDED.profile_image,
                            is_active = EXCLUDED.is_active,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING id
                    """, {
                        'email': user.get('email'),
                        'name': user.get('name'),
                        'password_hash': self.hash_password(user.get('password', 'default_password')),
                        'role': user.get('role', 'visitor'),
                        # profile_image: support placeholder/URL; if missing, try dedicated endpoint
                        'profile_image': self._download_image_as_data_url(user.get('profile_image')) if user.get('profile_image') else None,
                        'is_active': user.get('is_active', True),
                        'created_at': user.get('created_at'),
                        'updated_at': user.get('updated_at')
                    })
                    
                    result = cur.fetchone()
                    if result is None:
                        raise RuntimeError("Failed to insert/update user")
                    local_user_id = result['id']
                    logger.info(f"Utilisateur synchronisé: {user.get('email')} (ID: {local_user_id})")

                    # Si pas d'image fournie dans le listing, tenter /users/{id}/image
                    if not user.get('profile_image') and user.get('id'):
                        img = self.api_request_binary(f"/users/{user.get('id')}/image")
                        if img and img.get('content'):
                            b64 = base64.b64encode(img['content']).decode('utf-8')
                            data_url = f"data:{img.get('content_type','image/jpeg')};base64,{b64}"
                            cur.execute("UPDATE users SET profile_image=%s, updated_at=CURRENT_TIMESTAMP WHERE id=%s", (data_url, local_user_id))
                    
                except Exception as e:
                    logger.error(f"Erreur lors de la synchronisation de l'utilisateur {user.get('email', 'Unknown')}: {e}")
                    continue

    def sync_startups(self) -> None:
        """Synchronise les startups"""
        logger.info("Synchronisation des startups...")
        
        startups_data = self.api_request('/startups')
        if not startups_data:
            logger.warning("Aucune donnée startup récupérée")
            return

        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
            
        with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Handle direct list response or object with data field
            startup_list = startups_data if isinstance(startups_data, list) else startups_data.get('data', [])
            for startup in startup_list:
                try:
                    # Fetch details for each startup to get full fields (description, founders, etc.)
                    detailed = None
                    try:
                        sid = startup.get('id')
                        if sid is not None:
                            detailed = self.api_request(f"/startups/{sid}")
                    except Exception as _e:
                        logger.warning(f"Impossible de récupérer le détail de la startup {startup.get('name')}: {_e}")
                    # Merge list entry with detailed entry, detailed taking precedence
                    data = {**startup, **(detailed or {})}
                    
                    # Déduplication de la description si elle contient des répétitions
                    description = data.get('description', '')
                    if description and isinstance(description, str):
                        # Supprimer les répétitions de phrases entières
                        sentences = description.split('. ')
                        unique_sentences = []
                        seen_sentences = set()
                        for sentence in sentences:
                            sentence = sentence.strip()
                            if sentence and sentence not in seen_sentences:
                                seen_sentences.add(sentence)
                                unique_sentences.append(sentence)
                        data['description'] = '. '.join(unique_sentences) if unique_sentences else description

                    cur.execute("""
                        INSERT INTO startups (name, legal_status, address, email, phone, description, 
                                            website_url, social_media_url, project_status, needs, 
                                            sector, maturity, is_featured, logo, created_at, updated_at)
                        VALUES (%(name)s, %(legal_status)s, %(address)s, %(email)s, %(phone)s, 
                                %(description)s, %(website_url)s, %(social_media_url)s, %(project_status)s, 
                                %(needs)s, %(sector)s, %(maturity)s, %(is_featured)s, %(logo)s, 
                                %(created_at)s, %(updated_at)s)
                        ON CONFLICT (email) DO UPDATE SET
                            name = EXCLUDED.name,
                            legal_status = EXCLUDED.legal_status,
                            address = EXCLUDED.address,
                            phone = EXCLUDED.phone,
                            description = EXCLUDED.description,
                            website_url = EXCLUDED.website_url,
                            social_media_url = EXCLUDED.social_media_url,
                            project_status = EXCLUDED.project_status,
                            needs = EXCLUDED.needs,
                            sector = EXCLUDED.sector,
                            maturity = EXCLUDED.maturity,
                            is_featured = EXCLUDED.is_featured,
                            logo = EXCLUDED.logo,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING id
                    """, {
                        'name': data.get('name'),
                        'legal_status': data.get('legal_status'),
                        'address': data.get('address'),
                        'email': data.get('email'),
                        'phone': data.get('phone'),
                        'description': data.get('description'),
                        'website_url': data.get('website_url'),
                        'social_media_url': data.get('social_media_url'),
                        'project_status': self._extract_project_status(data) or 'Planning',
                        'needs': data.get('needs'),
                        'sector': data.get('sector'),
                        'maturity': data.get('maturity'),
                        'is_featured': data.get('is_featured', False),
                        'logo': data.get('logo'),
                        'created_at': data.get('created_at'),
                        'updated_at': data.get('updated_at')
                    })
                    
                    result = cur.fetchone()
                    if result is None:
                        raise RuntimeError("Failed to insert/update startup")
                    startup_id = result['id']
                    logger.info(f"Startup synchronisée: {data.get('name')} (ID: {startup_id})")

                    # Upsert founders if present in data (with deduplication)
                    founders: List[Dict[str, Any]] = []
                    founders_data = data.get('founders')
                    if founders_data:
                        if isinstance(founders_data, list):
                            founders = founders_data
                        else:
                            founders = [founders_data]
                    elif isinstance(detailed, dict):
                        detailed_founders = detailed.get('founders') or detailed.get('founder')
                        if detailed_founders:
                            if isinstance(detailed_founders, list):
                                founders = detailed_founders
                            else:
                                founders = [detailed_founders]
                    
                    logger.info(f"Founders trouvés pour {data.get('name')}: {len(founders)} fondateurs")
                    
                    if founders:
                        # Déduplication des fondateurs par nom (email optionnel)
                        seen_founders = set()
                        unique_founders = []
                        for f in founders:
                            founder_name = f.get('name', '')
                            if founder_name and founder_name not in seen_founders:
                                seen_founders.add(founder_name)
                                unique_founders.append(f)
                        
                        for f in unique_founders:
                            try:
                                founder_email = f.get('email')
                                founder_name = f.get('name')
                                
                                if founder_email:
                                    # Si on a un email, utiliser ON CONFLICT avec (startup_id, email)
                                    cur.execute("""
                                        INSERT INTO founders (startup_id, name, email, phone, role, bio, 
                                                            linkedin_url, profile_image, created_at, updated_at)
                                        VALUES (%(startup_id)s, %(name)s, %(email)s, %(phone)s, %(role)s, 
                                                %(bio)s, %(linkedin_url)s, %(profile_image)s, %(created_at)s, %(updated_at)s)
                                        ON CONFLICT (startup_id, email) DO UPDATE SET
                                            name = EXCLUDED.name,
                                            phone = EXCLUDED.phone,
                                            role = EXCLUDED.role,
                                            bio = EXCLUDED.bio,
                                            linkedin_url = EXCLUDED.linkedin_url,
                                            profile_image = EXCLUDED.profile_image,
                                            updated_at = CURRENT_TIMESTAMP
                                    """, {
                                        'startup_id': startup_id,
                                        'name': founder_name,
                                        'email': founder_email,
                                        'phone': f.get('phone'),
                                        'role': f.get('role'),
                                        'bio': f.get('bio'),
                                        'linkedin_url': f.get('linkedin_url'),
                                        'profile_image': f.get('profile_image'),
                                        'created_at': f.get('created_at'),
                                        'updated_at': f.get('updated_at')
                                    })
                                else:
                                    # Si pas d'email, vérifier d'abord s'il existe par nom et startup_id
                                    cur.execute("""
                                        SELECT id FROM founders 
                                        WHERE startup_id = %(startup_id)s AND name = %(name)s AND email IS NULL
                                    """, {
                                        'startup_id': startup_id,
                                        'name': founder_name
                                    })
                                    
                                    existing = cur.fetchone()
                                    
                                    if existing:
                                        # Mettre à jour l'existant
                                        cur.execute("""
                                            UPDATE founders SET
                                                phone = %(phone)s,
                                                role = %(role)s,
                                                bio = %(bio)s,
                                                linkedin_url = %(linkedin_url)s,
                                                profile_image = %(profile_image)s,
                                                updated_at = CURRENT_TIMESTAMP
                                            WHERE id = %(founder_id)s
                                        """, {
                                            'founder_id': existing[0],
                                            'phone': f.get('phone'),
                                            'role': f.get('role'),
                                            'bio': f.get('bio'),
                                            'linkedin_url': f.get('linkedin_url'),
                                            'profile_image': f.get('profile_image')
                                        })
                                    else:
                                        # Créer un nouveau
                                        cur.execute("""
                                            INSERT INTO founders (startup_id, name, email, phone, role, bio, 
                                                                linkedin_url, profile_image, created_at, updated_at)
                                            VALUES (%(startup_id)s, %(name)s, %(email)s, %(phone)s, %(role)s, 
                                                    %(bio)s, %(linkedin_url)s, %(profile_image)s, %(created_at)s, %(updated_at)s)
                                        """, {
                                            'startup_id': startup_id,
                                            'name': founder_name,
                                            'email': None,
                                            'phone': f.get('phone'),
                                            'role': f.get('role'),
                                            'bio': f.get('bio'),
                                            'linkedin_url': f.get('linkedin_url'),
                                            'profile_image': f.get('profile_image'),
                                            'created_at': f.get('created_at'),
                                            'updated_at': f.get('updated_at')
                                        })
                            except Exception as fe:
                                logger.warning(f"Échec upsert fondateur {founder_name} pour startup {data.get('name')}: {fe}")
                    
                except Exception as e:
                    logger.error(f"Erreur lors de la synchronisation de la startup {startup.get('name', 'Unknown')}: {e}")
                    continue


    def sync_investors(self) -> None:
        """Synchronise les investisseurs"""
        logger.info("Synchronisation des investisseurs...")
        
        investors_data = self.api_request('/investors')
        if not investors_data:
            logger.warning("Aucune donnée investisseur récupérée")
            return

        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
            
        with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Handle direct list response or object with data field
            investor_list = investors_data if isinstance(investors_data, list) else investors_data.get('data', [])
            for investor in investor_list:
                try:
                    cur.execute("""
                        INSERT INTO investors (name, legal_status, address, email, phone, 
                                             description, investor_type, investment_focus, logo, 
                                             created_at, updated_at)
                        VALUES (%(name)s, %(legal_status)s, %(address)s, %(email)s, %(phone)s, 
                                %(description)s, %(investor_type)s, %(investment_focus)s, %(logo)s, 
                                %(created_at)s, %(updated_at)s)
                        ON CONFLICT (email) DO UPDATE SET
                            name = EXCLUDED.name,
                            legal_status = EXCLUDED.legal_status,
                            address = EXCLUDED.address,
                            phone = EXCLUDED.phone,
                            description = EXCLUDED.description,
                            investor_type = EXCLUDED.investor_type,
                            investment_focus = EXCLUDED.investment_focus,
                            logo = EXCLUDED.logo,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING id
                    """, {
                        'name': investor.get('name'),
                        'legal_status': investor.get('legal_status'),
                        'address': investor.get('address'),
                        'email': investor.get('email'),
                        'phone': investor.get('phone'),
                        'description': investor.get('description'),
                        'investor_type': investor.get('investor_type'),
                        'investment_focus': investor.get('investment_focus'),
                        'logo': investor.get('logo'),
                        'created_at': investor.get('created_at'),
                        'updated_at': investor.get('updated_at')
                    })
                    
                    result = cur.fetchone()
                    if result is None:
                        raise RuntimeError("Failed to insert/update investor")
                    investor_id = result['id']
                    logger.info(f"Investisseur synchronisé: {investor.get('name')} (ID: {investor_id})")
                    
                except Exception as e:
                    logger.error(f"Erreur lors de la synchronisation de l'investisseur {investor.get('name', 'Unknown')}: {e}")
                    continue

    def sync_news(self) -> None:
        """Synchronise les actualités"""
        logger.info("Synchronisation des actualités...")
        
        news_data = self.api_request('/news')
        if not news_data:
            logger.warning("Aucune donnée actualité récupérée")
            return

        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
            
        with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Handle direct list response or object with data field
            news_list = news_data if isinstance(news_data, list) else news_data.get('data', [])
            for article in news_list:
                try:
                    # Tenter de récupérer le détail complet de l'article pour avoir la description complète
                    detailed = None
                    try:
                        aid = article.get('id')
                        if aid is not None:
                            detailed = self.api_request(f"/news/{aid}")
                    except Exception as _e:
                        logger.warning(f"Impossible de récupérer le détail de l'actualité {article.get('title')}: {_e}")

                    # Fusionner la ligne de liste et le détail (le détail a priorité)
                    data = {**article, **(detailed or {})}

                    cur.execute("""
                        INSERT INTO news (title, description, news_date, location, category, 
                                        startup_id, author_id, image, is_published, view_count, 
                                        created_at, updated_at)
                        VALUES (%(title)s, %(description)s, %(news_date)s, %(location)s, %(category)s, 
                                %(startup_id)s, %(author_id)s, %(image)s, %(is_published)s, %(view_count)s, 
                                %(created_at)s, %(updated_at)s)
                        ON CONFLICT (title, news_date) DO UPDATE SET
                            description = EXCLUDED.description,
                            location = EXCLUDED.location,
                            category = EXCLUDED.category,
                            startup_id = EXCLUDED.startup_id,
                            author_id = EXCLUDED.author_id,
                            image = EXCLUDED.image,
                            is_published = EXCLUDED.is_published,
                            view_count = EXCLUDED.view_count,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING id
                    """, {
                        'title': data.get('title'),
                        'description': data.get('description'),
                        'news_date': data.get('news_date'),
                        'location': data.get('location'),
                        'category': data.get('category'),
                        'startup_id': data.get('startup_id'),
                        'author_id': data.get('author_id'),
                        'image': data.get('image'),
                        'is_published': data.get('is_published', True),
                        'view_count': data.get('view_count', 0),
                        'created_at': data.get('created_at'),
                        'updated_at': data.get('updated_at')
                    })
                    
                    result = cur.fetchone()
                    if result is None:
                        raise RuntimeError("Failed to insert/update news")
                    news_id = result['id']
                    logger.info(f"Actualité synchronisée: {data.get('title')} (ID: {news_id})")

                    # Si pas d'image fournie, essayer l'endpoint dédié /news/{id}/image
                    if not data.get('image') and data.get('id'):
                        try:
                            img = self.api_request_binary(f"/news/{data.get('id')}/image")
                            if img and img.get('content') and self.db_conn is not None:
                                b64 = base64.b64encode(img['content']).decode('utf-8')
                                data_url = f"data:{img.get('content_type','image/jpeg')};base64,{b64}"
                                cur.execute("UPDATE news SET image=%s, updated_at=CURRENT_TIMESTAMP WHERE id=%s", (data_url, news_id))
                        except Exception as _img_e:
                            logger.debug(f"Pas d'image pour la news {data.get('title')}: {_img_e}")
                    
                except Exception as e:
                    logger.error(f"Erreur lors de la synchronisation de l'actualité {article.get('title', 'Unknown')}: {e}")
                    continue

    def sync_events(self) -> None:
        """Synchronise les événements"""
        logger.info("Synchronisation des événements...")
        
        events_data = self.api_request('/events')
        if not events_data:
            logger.warning("Aucune donnée événement récupérée")
            return

        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
            
        with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Handle direct list response or object with data field
            event_list = events_data if isinstance(events_data, list) else events_data.get('data', [])
            for event in event_list:
                try:
                    # Utiliser le champ dates de l'API JEB
                    dates_str = event.get('dates')
                    event_date = None
                    
                    # Essayer de parser la date si elle existe
                    if dates_str:
                        try:
                            # Essayer plusieurs formats de date courants
                            import datetime
                            # Format ISO: 2024-12-15T10:30:00
                            if 'T' in dates_str:
                                event_date = datetime.datetime.fromisoformat(dates_str.replace('Z', '+00:00'))
                            # Format date simple: 2024-12-15
                            elif '-' in dates_str and len(dates_str) >= 10:
                                event_date = datetime.datetime.strptime(dates_str[:10], '%Y-%m-%d')
                        except (ValueError, TypeError) as e:
                            # Si ce n'est pas parsable, laisser null pour l'instant
                            event_date = None
                    
                    cur.execute("""
                        INSERT INTO events (name, description, event_date, location, 
                                          event_type, target_audience, max_participants, current_participants, 
                                          registration_required, registration_url, image, is_published, 
                                          created_at, updated_at)
                        VALUES (%(name)s, %(description)s, %(event_date)s, %(location)s, %(event_type)s, 
                                %(target_audience)s, %(max_participants)s, %(current_participants)s, 
                                %(registration_required)s, %(registration_url)s, %(image)s, %(is_published)s, 
                                %(created_at)s, %(updated_at)s)
                        ON CONFLICT (name, event_date) DO UPDATE SET
                            description = EXCLUDED.description,
                            location = EXCLUDED.location,
                            event_type = EXCLUDED.event_type,
                            target_audience = EXCLUDED.target_audience,
                            max_participants = EXCLUDED.max_participants,
                            current_participants = EXCLUDED.current_participants,
                            registration_required = EXCLUDED.registration_required,
                            registration_url = EXCLUDED.registration_url,
                            image = EXCLUDED.image,
                            is_published = EXCLUDED.is_published,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING id
                    """, {
                        'name': event.get('name'),
                        'description': event.get('description'),
                        'event_date': event_date,
                        'location': event.get('location'),
                        'event_type': event.get('event_type'),
                        'target_audience': event.get('target_audience'),
                        'max_participants': event.get('max_participants'),
                        'current_participants': event.get('current_participants', 0),
                        'registration_required': event.get('registration_required', False),
                        'registration_url': event.get('registration_url'),
                        'image': self._download_image_as_data_url(event.get('image')) if event.get('image') else None,
                        'is_published': event.get('is_published', True),
                        'created_at': event.get('created_at'),
                        'updated_at': event.get('updated_at')
                    })
                    
                    result = cur.fetchone()
                    if result is None:
                        raise RuntimeError("Failed to insert/update event")
                    local_event_id = result['id']
                    logger.info(f"Événement synchronisé: {event.get('name')} (ID: {local_event_id})")

                    # Si l'image n'était pas dans la liste, essayer l'endpoint dédié
                    if not event.get('image') and event.get('id'):
                        img = self.api_request_binary(f"/events/{event.get('id')}/image")
                        if img and img.get('content'):
                            b64 = base64.b64encode(img['content']).decode('utf-8')
                            data_url = f"data:{img.get('content_type','image/jpeg')};base64,{b64}"
                            cur.execute("UPDATE events SET image=%s, updated_at=CURRENT_TIMESTAMP WHERE id=%s", (data_url, local_event_id))
                    
                except Exception as e:
                    logger.error(f"Erreur lors de la synchronisation de l'événement {event.get('name', 'Unknown')}: {e}")
                    continue

    def sync_opportunities(self) -> None:
        """Synchronise les opportunités"""
        logger.info("Synchronisation des opportunités...")
        
        opportunities_data = self.api_request('/opportunities')
        if not opportunities_data:
            logger.warning("Aucune donnée opportunité récupérée")
            return

        if self.db_conn is None:
            raise RuntimeError("Database connection is not established")
            
        with self.db_conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Handle direct list response or object with data field
            opportunity_list = opportunities_data if isinstance(opportunities_data, list) else opportunities_data.get('data', [])
            for opportunity in opportunity_list:
                try:
                    cur.execute("""
                        INSERT INTO opportunities (title, description, opportunity_type, amount, 
                                                 deadline, eligibility_criteria, application_url, 
                                                 contact_email, is_active, created_by, created_at, updated_at)
                        VALUES (%(title)s, %(description)s, %(opportunity_type)s, %(amount)s, 
                                %(deadline)s, %(eligibility_criteria)s, %(application_url)s, 
                                %(contact_email)s, %(is_active)s, %(created_by)s, %(created_at)s, %(updated_at)s)
                        ON CONFLICT (title, deadline) DO UPDATE SET
                            description = EXCLUDED.description,
                            opportunity_type = EXCLUDED.opportunity_type,
                            amount = EXCLUDED.amount,
                            eligibility_criteria = EXCLUDED.eligibility_criteria,
                            application_url = EXCLUDED.application_url,
                            contact_email = EXCLUDED.contact_email,
                            is_active = EXCLUDED.is_active,
                            created_by = EXCLUDED.created_by,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING id
                    """, {
                        'title': opportunity.get('title'),
                        'description': opportunity.get('description'),
                        'opportunity_type': opportunity.get('opportunity_type'),
                        'amount': opportunity.get('amount'),
                        'deadline': opportunity.get('deadline'),
                        'eligibility_criteria': opportunity.get('eligibility_criteria'),
                        'application_url': opportunity.get('application_url'),
                        'contact_email': opportunity.get('contact_email'),
                        'is_active': opportunity.get('is_active', True),
                        'created_by': opportunity.get('created_by'),
                        'created_at': opportunity.get('created_at'),
                        'updated_at': opportunity.get('updated_at')
                    })
                    
                    result = cur.fetchone()
                    if result is None:
                        raise RuntimeError("Failed to insert/update opportunity")
                    opportunity_id = result['id']
                    logger.info(f"Opportunité synchronisée: {opportunity.get('title')} (ID: {opportunity_id})")
                    
                except Exception as e:
                    logger.error(f"Erreur lors de la synchronisation de l'opportunité {opportunity.get('title', 'Unknown')}: {e}")
                    continue

    def discover_endpoints(self) -> Dict[str, Any]:
        """Découvre les endpoints disponibles et teste leur accessibilité."""
        logger.info("Découverte des endpoints en cours...")
        
        # Liste des endpoints courants à tester
        endpoints_to_test = [
            '/users',
            '/startups',
            '/founders',
            '/investors',
            '/news',
            '/events',
            '/opportunities'
        ]
        
        discovered_data = {}
        for endpoint in endpoints_to_test:
            logger.info(f"Test de l'endpoint: {endpoint}")
            try:
                response_data = self.api_request(endpoint)
                if response_data is not None:
                    # Tente d'extraire des informations pertinentes de la réponse
                    status = "OK"
                    content_type = "application/json" # On suppose JSON pour cette API
                    data_preview = json.dumps(response_data, indent=2)[:200] + "..." if response_data else ""

                    discovered_data[endpoint] = {
                        'status': status,
                        'content_type': content_type,
                        'data_preview': data_preview
                    }
                    logger.info(f"Endpoint {endpoint} découvert avec succès.")
                else:
                    logger.warning(f"Endpoint {endpoint} n'a pas retourné de données valides ou a échoué.")
            except Exception as e:
                logger.error(f"Erreur lors de la découverte de l'endpoint {endpoint}: {e}")
        return discovered_data

    def sync_all(self) -> None:
        """Synchronise toutes les données de l'API vers la base de données"""
        logger.info("Début de la synchronisation complète...")
        
        try:
            self.connect_db()
            
            # S'assurer que le schéma existe avant la synchronisation
            self.ensure_schema_exists()
            
            # Synchronisation dans l'ordre pour respecter les contraintes de clés étrangères
            self.sync_users()
            self.sync_startups()
            self.sync_investors()
            self.sync_news()
            self.sync_events()
            self.sync_opportunities()
            
            # Commit de toutes les modifications
            if self.db_conn is not None:
                self.db_conn.commit()
            logger.info("Synchronisation complète terminée avec succès")

            # Sauvegarde JSON de la base après commit
            self.backup_database_to_json()
            
        except Exception as e:
            logger.error(f"Erreur lors de la synchronisation: {e}")
            if self.db_conn:
                self.db_conn.rollback()
            raise
        finally:
            self.close_db()

    def _download_image_as_data_url(self, url_or_data: Optional[str]) -> Optional[str]:
        """Télécharge une image (si URL) et retourne une data URL base64. Si déjà en data URL, renvoie inchangée.
        Accepte aussi du pur base64 et ajoute un préfixe JPEG.
        """
        if not url_or_data:
            return None
        data = str(url_or_data)
        # Déjà une data URL
        if data.startswith('data:image'):
            return data
        # Déjà base64 sans préfixe
        try:
            # Test rapide si c'est du base64 plausible
            base64.b64decode(data, validate=True)
            return f"data:image/jpeg;base64,{data}"
        except Exception:
            pass
        # Sinon, on considère que c'est une URL
        try:
            resp = self.session.get(data, timeout=15)
            resp.raise_for_status()
            content_type = resp.headers.get('Content-Type', 'image/jpeg')
            b64 = base64.b64encode(resp.content).decode('utf-8')
            return f"data:{content_type};base64,{b64}"
        except Exception as e:
            logger.warning(f"Téléchargement image échoué ({data}): {e}")
            return None

def main():
    """Fonction principale"""
    import sys
    
    # Vous pouvez overrider les variables d'environnement si nécessaire
    api_url = os.getenv('JEB_API_URL', JEB_API_URL)
    api_key = os.getenv('JEB_API_KEY', JEB_API_KEY)
    
    # Configuration DB depuis les variables d'environnement ou utiliser les valeurs par défaut
    db_config = {
        'host': os.getenv('DB_HOST', DB_CONFIG['host']),
        'port': os.getenv('DB_PORT', DB_CONFIG['port']),
        'database': os.getenv('DB_NAME', DB_CONFIG['database']),
        'user': os.getenv('DB_USER', DB_CONFIG['user']),
        'password': os.getenv('DB_PASSWORD', DB_CONFIG['password'])
    }
    
    sync_tool = JEBAPISync(api_url, api_key, db_config)
    
    # Vérifier si l'argument "discover" est passé
    if len(sys.argv) > 1 and sys.argv[1] == "discover":
        logger.info("Mode découverte d'endpoints activé")
        endpoints = sync_tool.discover_endpoints()
        if endpoints:
            print("\n=== ENDPOINTS DÉCOUVERTS ===")
            for endpoint, info in endpoints.items():
                print(f"✅ {endpoint}")
                print(f"   Status: {info['status']}")
                print(f"   Content-Type: {info['content_type']}")
                print(f"   Preview: {info['data_preview'][:100]}...")
                print("-" * 50)
        else:
            print("❌ Aucun endpoint fonctionnel trouvé")
        return
    
    try:
        sync_tool.sync_all()
    except Exception as e:
        logger.error(f"Échec de la synchronisation: {e}")
        exit(1)

if __name__ == "__main__":
    main()