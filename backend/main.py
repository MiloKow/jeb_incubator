from fastapi import FastAPI, Depends, HTTPException, Response, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from fastapi.security import OAuth2PasswordRequestForm
import os
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from sqlalchemy import text, or_
from typing import List, Optional
import base64
import uvicorn
from datetime import datetime, timedelta

from database import get_db
from models import User, Startup, Investor, News, Event, Founder, Conversation, ChatMessage, Opportunity, StartupInvestor, EventRegistration, OpportunityApplication
from schemas import (
    UserCreate, UserUpdate, User as UserSchema,
    StartupCreate, StartupUpdate, Startup as StartupSchema,
    InvestorCreate, InvestorUpdate, Investor as InvestorSchema,
    NewsCreate, NewsUpdate, News as NewsSchema,
    EventCreate, EventUpdate, Event as EventSchema,
    FounderCreate, FounderUpdate, Founder as FounderSchema,
    UserLogin, UserRegister, PasswordReset, PasswordResetRequest, PasswordResetConfirm, Token,
    ConversationCreate, ConversationUpdate, Conversation as ConversationSchema, ConversationWithMessages,
    ChatMessageCreate, ChatMessageUpdate, ChatMessage as ChatMessageSchema, ChatMessageSend,
    OpportunityCreate, OpportunityUpdate, Opportunity as OpportunitySchema,
    OpportunityApplicationCreate, OpportunityApplicationUpdate, OpportunityApplication as OpportunityApplicationSchema,
    InvestmentData,
    EventRegistrationCreate, EventRegistration as EventRegistrationSchema
)
from auth import (
    authenticate_user, get_password_hash, create_access_token,
    get_current_active_user, ACCESS_TOKEN_EXPIRE_MINUTES
)
from email_service import (
    create_reset_token, verify_reset_token, clear_reset_token, send_reset_email
)
from analytics_service import AnalyticsService

app = FastAPI(title="JEB Incubator API", description="API for accessing JEB Incubator database")

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4000",
        "http://127.0.0.1:4000",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://*.vercel.app",  # Pour Vercel
        "https://jeb-incubator-website.vercel.app"  # URL spécifique Vercel
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "JEB Incubator API", "version": "1.0.0"}

# ===== ENDPOINTS D'AUTHENTIFICATION =====

@app.post("/register", response_model=UserSchema)
def register_user(user: UserRegister, db: Session = Depends(get_db)):
    """Enregistre un nouvel utilisateur"""
    print(f"[DEBUG] Tentative d'enregistrement pour: {user.email}")
    print(f"[DEBUG] Données reçues: {user}")

    # Vérifier si l'utilisateur existe déjà
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        print(f"[DEBUG] Utilisateur déjà existant: {user.email}")
        raise HTTPException(
            status_code=400,
            detail="Un utilisateur avec cet email existe déjà"
        )

    # Créer le nouvel utilisateur
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        name=user.name,
        password_hash=hashed_password,
        role=user.role,
        founder_id=user.founder_id,
        investor_id=user.investor_id,
        partner_id=user.partner_id,
        profile_image=user.profile_image,
        is_active=user.is_active
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.post("/login", response_model=Token)
def login_user(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Connecte un utilisateur et retourne un token JWT"""
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Mettre à jour la dernière connexion
    setattr(user, 'last_login', datetime.utcnow())
    db.commit()

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/reset-password")
def reset_password(password_reset: PasswordReset, db: Session = Depends(get_db)):
    """Réinitialise le mot de passe d'un utilisateur (pour les utilisateurs de l'API)"""
    user = db.query(User).filter(User.email == password_reset.email).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail="Utilisateur non trouvé"
        )

    # Vérifier si l'utilisateur a un mot de passe hashé (utilisateur normal)
    if user.password_hash and not user.password_hash.startswith("$2b$"):
        raise HTTPException(
            status_code=400,
            detail="Cet utilisateur a déjà un mot de passe défini. Utilisez la fonction de changement de mot de passe."
        )

    # Mettre à jour le mot de passe
    setattr(user, 'password_hash', get_password_hash(password_reset.new_password))
    db.commit()

    return {"message": "Mot de passe mis à jour avec succès"}

@app.post("/forgot-password")
def forgot_password(request: PasswordResetRequest, db: Session = Depends(get_db)):
    """Envoie un email de réinitialisation de mot de passe"""
    user = db.query(User).filter(User.email == request.email).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail="No account found with this email address. Please check your email or create a new account."
        )

    # Créer le token de réinitialisation
    token = create_reset_token(user, db)

    # Envoyer l'email
    success = send_reset_email(str(user.email), token, str(user.name))

    if not success:
        raise HTTPException(
            status_code=500,
            detail="Failed to send reset email. Please try again later."
        )

    return {"message": "Password reset link has been sent to your email address."}

@app.post("/reset-password-confirm")
def reset_password_confirm(request: PasswordResetConfirm, db: Session = Depends(get_db)):
    """Confirme la réinitialisation de mot de passe avec le token"""
    # Vérifier le token
    user = verify_reset_token(request.token, db)
    if not user:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired reset token"
        )

    # Mettre à jour le mot de passe
    setattr(user, 'password_hash', get_password_hash(request.new_password))

    # Supprimer le token de réinitialisation
    clear_reset_token(user, db)

    return {"message": "Password has been reset successfully"}

@app.get("/me", response_model=UserSchema)
def read_users_me(current_user: User = Depends(get_current_active_user)):
    """Récupère les informations de l'utilisateur connecté"""
    return current_user

@app.put("/me", response_model=UserSchema)
def update_user_me(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Met à jour les informations de l'utilisateur connecté"""
    update_data = user_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(current_user, field, value)
        db.commit()
        db.refresh(current_user)
    return current_user

@app.post("/me/profile-image")
def upload_profile_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Met à jour la photo de profil de l'utilisateur connecté"""
    # Vérifier que c'est une image
    if not file.content_type or not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="Le fichier doit être une image")

    # Limiter la taille (5MB max)
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="L'image ne doit pas dépasser 5MB")

    try:
        # Lire le contenu du fichier
        content = file.file.read()

        # Convertir en base64
        import base64
        b64_content = base64.b64encode(content).decode('utf-8')

        # Créer la data URL
        data_url = f"data:{file.content_type};base64,{b64_content}"

        # Mettre à jour la base de données
        setattr(current_user, 'profile_image', data_url)
        db.commit()
        db.refresh(current_user)

        return {"message": "Photo de profil mise à jour avec succès", "profile_image": data_url}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'upload: {str(e)}")

# Users endpoints
@app.get("/users", response_model=List[dict])
def get_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    users = db.query(User).offset(skip).limit(limit).all()
    return [{"id": u.id, "name": u.name, "email": u.email, "role": u.role, "is_active": u.is_active, "created_at": u.created_at, "profile_image": u.profile_image} for u in users]

# ===== ENDPOINT POUR RECHERCHER UN UTILISATEUR PAR EMAIL =====
# IMPORTANT: Ces endpoints doivent être AVANT /users/{user_id} pour éviter les conflits de route
@app.get("/users/search")
def search_user_by_email(email: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    """Recherche un utilisateur par email exact"""
    print(f"=== DEBUG search_user_by_email ===")
    print(f"Email parameter received: '{email}'")
    print(f"Current user: {current_user.email if current_user else 'None'}")

    if not email or not email.strip():
        raise HTTPException(status_code=400, detail="Email parameter is required")

    user = db.query(User).filter(User.email == email.strip()).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user.id, "name": user.name, "email": user.email}

@app.get("/users/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "is_active": user.is_active, "created_at": user.created_at, "profile_image": user.profile_image}

@app.post("/users", response_model=UserSchema)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    """Crée un utilisateur (pour les utilisateurs de l'API avec mot de passe en clair)"""
    # Vérifier si l'utilisateur existe déjà
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=400,
            detail="Un utilisateur avec cet email existe déjà"
        )

    # Créer l'utilisateur avec le mot de passe hashé
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        name=user.name,
        password_hash=hashed_password,
        role=user.role,
        founder_id=user.founder_id,
        investor_id=user.investor_id,
        partner_id=user.partner_id,
        profile_image=user.profile_image,
        is_active=user.is_active
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.put("/users/{user_id}", response_model=UserSchema)
def update_user(user_id: int, user_update: UserUpdate, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.id == user_id).first()
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")

    update_data = user_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(db_user, field, value)
        db.commit()
        db.refresh(db_user)
    return db_user

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.id == user_id).first()
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(db_user)
    db.commit()
    return {"message": "User deleted successfully"}

# Image endpoint for users
@app.get("/users/{user_id}/image")
def get_user_image(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.profile_image:
        raise HTTPException(status_code=404, detail="Image not found")
    data = user.profile_image
    # Support either pure base64 or data URL
    if data.startswith("data:image"):
        try:
            header, b64 = data.split(",", 1)
            mime = header.split(";")[0].split(":")[1]
            return Response(content=base64.b64decode(b64), media_type=mime)
        except Exception:
            pass
    # Fallback assume jpeg
    try:
        raw = base64.b64decode(data)
        return Response(content=raw, media_type="image/jpeg")
    except Exception:
        raise HTTPException(status_code=415, detail="Invalid stored image format")

# Startups endpoints
@app.get("/startups", response_model=List[dict])
def get_startups(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    startups = db.query(Startup).offset(skip).limit(limit).all()
    result = []
    for s in startups:
        # Récupérer les fondateurs pour chaque startup
        founders = db.query(Founder).filter(Founder.startup_id == s.id).all()
        founders_data = [{"name": f.name, "email": f.email, "role": f.role} for f in founders]

        result.append({
            "id": s.id,
            "name": s.name,
            "email": s.email,
            "description": s.description,
            "sector": s.sector,
            "maturity": s.maturity,
            "is_featured": s.is_featured,
            "project_status": s.project_status,
            "created_at": s.created_at,
            "updated_at": s.updated_at,
            "website_url": s.website_url,
            "needs": s.needs,
            "legal_status": s.legal_status,
            "address": s.address,
            "founders": founders_data,
            "view_count": s.view_count,
            "website_view_count": s.website_view_count,
            "social_view_count": s.social_view_count
        })
    return result

@app.get("/startups/{startup_id}")
def get_startup(startup_id: int, db: Session = Depends(get_db)):
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Récupérer les fondateurs pour cette startup avec tous les champs
    founders = db.query(Founder).filter(Founder.startup_id == startup_id).all()
    founders_data = [{
        "id": f.id,
        "name": f.name,
        "email": f.email,
        "phone": f.phone,
        "role": f.role,
        "bio": f.bio,
        "linkedin_url": f.linkedin_url,
        "profile_image": f.profile_image
    } for f in founders]

    return {
        "id": startup.id,
        "name": startup.name,
        "legal_status": startup.legal_status,
        "address": startup.address,
        "email": startup.email,
        "phone": startup.phone,
        "description": startup.description,
        "website_url": startup.website_url,
        "social_media_url": startup.social_media_url,
        "project_status": startup.project_status,
        "needs": startup.needs,
        "sector": startup.sector,
        "maturity": startup.maturity,
        "is_featured": startup.is_featured,
        "logo": startup.logo,
        "view_count": startup.view_count,
        "website_view_count": startup.website_view_count,
        "social_view_count": startup.social_view_count,
        "created_at": startup.created_at,
        "updated_at": startup.updated_at,
        "founders": founders_data
    }

@app.get("/startups/{startup_id}/investors")
def get_startup_investors(startup_id: int, db: Session = Depends(get_db)):
    """Liste les investisseurs liés à une startup"""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    links = db.query(StartupInvestor).filter(StartupInvestor.startup_id == startup_id).all()
    investor_ids = [link.investor_id for link in links]
    if not investor_ids:
        return []
    investors = db.query(Investor).filter(Investor.id.in__(investor_ids)).all()
    return [{
        "id": i.id,
        "name": i.name,
        "email": i.email,
        "investor_type": i.investor_type,
        "investment_focus": i.investment_focus,
    } for i in investors]

@app.post("/startups/{startup_id}/invest")
def invest_in_startup(
    startup_id: int,
    investment_data: InvestmentData,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """L'utilisateur courant devient investor et est lié au projet.
    - S'il n'a pas encore d'entité Investor, on la crée minimalement à partir de son profil.
    - Son rôle passe à "investor" si besoin et son investor_id est renseigné.
    - On ajoute l'association StartupInvestor si elle n'existe pas déjà.
    """
    # Vérifier la startup
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Récupérer les données optionnelles du formulaire
    investor_type = investment_data.investor_type
    investment_focus = investment_data.investment_focus

    # Assurer l'entité Investor
    investor_entity = None
    if current_user.investor_id:
        investor_entity = db.query(Investor).filter(Investor.id == current_user.investor_id).first()

    if investor_entity is None:
        # Créer un investor avec les données du formulaire
        investor_entity = Investor(
            name=current_user.name,
            email=current_user.email,
            investor_type=investor_type,
            investment_focus=investment_focus,
        )
        db.add(investor_entity)
        db.commit()
        db.refresh(investor_entity)

        # Lier à l'utilisateur
        current_user.investor_id = investor_entity.id
        db.add(current_user)  # Ajouter à la session
    else:
        # Mettre à jour les informations si fournies
        if investor_type:
            setattr(investor_entity, 'investor_type', investor_type)
        if investment_focus:
            setattr(investor_entity, 'investment_focus', investment_focus)
        db.add(investor_entity)  # Ajouter les modifications à la session

    # Mettre à jour le rôle si nécessaire
    if current_user.role != "investor":
        setattr(current_user, 'role', 'investor')
        db.add(current_user)  # S'assurer que l'utilisateur est dans la session

    # S'assurer que le lien n'existe pas déjà
    existing = db.query(StartupInvestor).filter(
        StartupInvestor.startup_id == startup_id,
        StartupInvestor.investor_id == investor_entity.id
    ).first()

    is_new_investment = False
    if existing is None:
        link = StartupInvestor(startup_id=startup_id, investor_id=investor_entity.id)
        db.add(link)
        is_new_investment = True

    db.commit()

    # Créer automatiquement une conversation si c'est un nouvel investissement
    if is_new_investment:
        existing_conversation = db.query(Conversation).filter(
            Conversation.startup_id == startup_id,
            Conversation.investor_id == investor_entity.id
        ).first()

        if not existing_conversation:
            conversation = Conversation(
                startup_id=startup_id,
                investor_id=investor_entity.id,
                subject=f"Discussion entre {startup.name} et {investor_entity.name}",
                is_active=True
            )
            db.add(conversation)
            db.commit()
            db.refresh(conversation)

            # Créer un premier message automatique avec les informations de l'investissement
            first_message_content = f"""Hello! I'm interested in investing in {startup.name}.

Here are my investment details:
• Investor Type: {investor_type}
• Investment Focus: {investment_focus}

I look forward to discussing this opportunity with you!"""

            first_message = ChatMessage(
                conversation_id=conversation.id,
                sender_id=current_user.id,
                content=first_message_content,
                message_type="text",
                is_read=False
            )
            db.add(first_message)
            db.commit()

    return {
        "message": "Investment link created and role updated",
        "investor_id": investor_entity.id,
        "user_role": current_user.role,
        "is_new_investment": is_new_investment
    }


@app.post("/startups/{startup_id}/increment-view")
def increment_startup_view_count(startup_id: int, db: Session = Depends(get_db)):
    """Incrémente le compteur de vues dans l'application pour une startup"""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Incrémenter le compteur de vues dans l'application
    setattr(startup, 'view_count', startup.view_count + 1)
    db.commit()
    db.refresh(startup)

    return {"message": "View count incremented successfully", "view_count": startup.view_count}

@app.post("/startups/{startup_id}/increment-website-click")
def increment_startup_website_click_count(startup_id: int, db: Session = Depends(get_db)):
    """Incrémente le compteur de clics sur le site web pour une startup"""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Incrémenter le compteur de clics sur le site web
    setattr(startup, 'website_view_count', startup.website_view_count + 1)
    db.commit()
    db.refresh(startup)

    return {"message": "Website click count incremented successfully", "website_view_count": startup.website_view_count}

@app.post("/startups/{startup_id}/increment-social-click")
def increment_startup_social_click_count(startup_id: int, db: Session = Depends(get_db)):
    """Incrémente le compteur de clics sur les réseaux sociaux pour une startup"""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Incrémenter le compteur de clics sur les réseaux sociaux
    setattr(startup, 'social_view_count', startup.social_view_count + 1)
    db.commit()
    db.refresh(startup)

    return {"message": "Social media click count incremented successfully", "social_view_count": startup.social_view_count}

@app.post("/startups", response_model=StartupSchema)
def create_startup(startup: StartupCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    try:
        print("=== DEBUG CREATE STARTUP BACKEND ===")
        print(f"Received startup data: {startup.dict()}")
        print(f"Website URL: {startup.website_url}")
        print(f"Current user: {current_user.email}")

        # Check if startup with email already exists
        existing_startup = db.query(Startup).filter(Startup.email == startup.email).first()
        if existing_startup:
            raise HTTPException(status_code=400, detail="A startup with this email already exists")

        startup_data = startup.dict()
        print(f"Startup data dict: {startup_data}")

        db_startup = Startup(**startup_data)
        print(f"DB startup website_url: {db_startup.website_url}")

        db.add(db_startup)
        db.commit()
        db.refresh(db_startup)

        print(f"Final DB startup website_url: {db_startup.website_url}")

        # Automatically add the current user as a founder
        if current_user:
            founder_data = {
                "startup_id": db_startup.id,
                "name": current_user.name,
                "email": current_user.email,
                "role": "Founder"
            }
            db_founder = Founder(**founder_data)
            db.add(db_founder)
            db.commit()

        return db_startup
    except HTTPException:
        raise  # Re-raise HTTP exceptions as they are
    except Exception as e:
        db.rollback()
        if "duplicate key value violates unique constraint" in str(e).lower():
            raise HTTPException(status_code=400, detail="A startup with this email already exists")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/startups/visitor-create", response_model=StartupSchema)
def create_startup_as_visitor(startup: StartupCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    """
    Allow a visitor to create a startup project and automatically become a founder
    """
    try:
        print("=== DEBUG VISITOR CREATE STARTUP ===")
        print(f"Received startup data: {startup.dict()}")
        print(f"Current user: {current_user.email}, role: {current_user.role}")

        # Check if startup with email already exists
        existing_startup = db.query(Startup).filter(Startup.email == startup.email).first()
        if existing_startup:
            raise HTTPException(status_code=400, detail="A startup with this email already exists")

        # Create the startup
        startup_data = startup.dict()
        db_startup = Startup(**startup_data)

        db.add(db_startup)
        db.commit()
        db.refresh(db_startup)

        # Create founder entry for the startup
        founder_data = {
            "startup_id": db_startup.id,
            "name": current_user.name,
            "email": current_user.email,
            "role": "Founder"
        }
        db_founder = Founder(**founder_data)
        db.add(db_founder)
        db.commit()
        db.refresh(db_founder)

        # Convert user to founder role if they are a visitor and update founder_id
        if current_user.role == "visitor":
            print(f"Converting visitor {current_user.email} to founder")
            # Update user role and founder_id using SQLAlchemy update
            db.query(User).filter(User.id == current_user.id).update({
                "role": "founder",
                "founder_id": db_founder.id
            })
            db.commit()

        print(f"Successfully created startup and converted user to founder")
        return db_startup

    except HTTPException:
        raise  # Re-raise HTTP exceptions as they are
    except Exception as e:
        db.rollback()
        print(f"Error in visitor create startup: {str(e)}")
        if "duplicate key value violates unique constraint" in str(e).lower():
            raise HTTPException(status_code=400, detail="A startup with this email already exists")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.put("/startups/{startup_id}", response_model=StartupSchema)
def update_startup(startup_id: int, startup_update: StartupUpdate, db: Session = Depends(get_db)):
    try:
        db_startup = db.query(Startup).filter(Startup.id == startup_id).first()
        if db_startup is None:
            raise HTTPException(status_code=404, detail="Startup not found")

        update_data = startup_update.dict(exclude_unset=True)
        if update_data:
            # Check if email is being updated and if it already exists
            if 'email' in update_data and update_data['email'] != db_startup.email:
                existing_startup = db.query(Startup).filter(
                    Startup.email == update_data['email'],
                    Startup.id != startup_id
                ).first()
                if existing_startup:
                    raise HTTPException(status_code=400, detail="A startup with this email already exists")

            for field, value in update_data.items():
                setattr(db_startup, field, value)
            db.commit()
            db.refresh(db_startup)
        return db_startup
    except HTTPException:
        raise  # Re-raise HTTP exceptions as they are
    except Exception as e:
        db.rollback()
        if "duplicate key value violates unique constraint" in str(e).lower():
            raise HTTPException(status_code=400, detail="A startup with this email already exists")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.delete("/startups/{startup_id}")
def delete_startup(startup_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    try:
        db_startup = db.query(Startup).filter(Startup.id == startup_id).first()
        if db_startup is None:
            raise HTTPException(status_code=404, detail="Startup not found")

        # Delete related records first to avoid foreign key constraint issues

        # Delete related founders
        db.query(Founder).filter(Founder.startup_id == startup_id).delete()

        # Delete related news
        db.query(News).filter(News.startup_id == startup_id).delete()

        # Delete related conversations and their messages
        conversations = db.query(Conversation).filter(Conversation.startup_id == startup_id).all()
        for conv in conversations:
            # Delete chat messages for each conversation
            db.query(ChatMessage).filter(ChatMessage.conversation_id == conv.id).delete()
        # Delete conversations
        db.query(Conversation).filter(Conversation.startup_id == startup_id).delete()

        # Finally, delete the startup
        db.delete(db_startup)
        db.commit()

        return {"message": "Startup deleted successfully"}
    except Exception as e:
        db.rollback()
        print(f"Error deleting startup {startup_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete startup: {str(e)}")

# Image endpoint for events
@app.get("/events/{event_id}/image")
def get_event_image(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    if not event.image:
        raise HTTPException(status_code=404, detail="Image not found")
    data = event.image
    if data.startswith("data:image"):
        try:
            header, b64 = data.split(",", 1)
            mime = header.split(";")[0].split(":")[1]
            return Response(content=base64.b64decode(b64), media_type=mime)
        except Exception:
            pass
    try:
        raw = base64.b64decode(data)
        return Response(content=raw, media_type="image/jpeg")
    except Exception:
        raise HTTPException(status_code=415, detail="Invalid stored image format")

# Investors endpoints
@app.get("/investors", response_model=List[dict])
def get_investors(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    investors = db.query(Investor).offset(skip).limit(limit).all()
    return [{"id": i.id, "name": i.name, "email": i.email, "legal_status": i.legal_status, "investor_type": i.investor_type, "investment_focus": i.investment_focus} for i in investors]

@app.get("/investors/{investor_id}")
def get_investor(investor_id: int, db: Session = Depends(get_db)):
    investor = db.query(Investor).filter(Investor.id == investor_id).first()
    if investor is None:
        raise HTTPException(status_code=404, detail="Investor not found")
    return {"id": investor.id, "name": investor.name, "email": investor.email, "legal_status": investor.legal_status, "investor_type": investor.investor_type, "investment_focus": investor.investment_focus}

@app.post("/investors", response_model=InvestorSchema)
def create_investor(investor: InvestorCreate, db: Session = Depends(get_db)):
    db_investor = Investor(**investor.dict())
    db.add(db_investor)
    db.commit()
    db.refresh(db_investor)
    return db_investor

@app.put("/investors/{investor_id}", response_model=InvestorSchema)
def update_investor(investor_id: int, investor_update: InvestorUpdate, db: Session = Depends(get_db)):
    db_investor = db.query(Investor).filter(Investor.id == investor_id).first()
    if db_investor is None:
        raise HTTPException(status_code=404, detail="Investor not found")

    update_data = investor_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(db_investor, field, value)
        db.commit()
        db.refresh(db_investor)
    return db_investor

@app.delete("/investors/{investor_id}")
def delete_investor(investor_id: int, db: Session = Depends(get_db)):
    db_investor = db.query(Investor).filter(Investor.id == investor_id).first()
    if db_investor is None:
        raise HTTPException(status_code=404, detail="Investor not found")
    db.delete(db_investor)
    db.commit()
    return {"message": "Investor deleted successfully"}

# News endpoints
@app.get("/news", response_model=List[dict])
def get_news(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    news = db.query(News).offset(skip).limit(limit).all()
    return [{
        "id": n.id,
        "title": n.title,
        "description": n.description,
        "news_date": n.news_date,
        "category": n.category,
        "location": n.location,
        "image": n.image,
        "is_published": n.is_published,
        "view_count": getattr(n, 'view_count', 0) or 0
    } for n in news]

@app.get("/news/{news_id}")
def get_news_item(news_id: int, db: Session = Depends(get_db)):
    news = db.query(News).filter(News.id == news_id).first()
    if news is None:
        raise HTTPException(status_code=404, detail="News not found")
    # Increment view count when the news item is fetched
    try:
        current_views = getattr(news, 'view_count', 0) or 0
        setattr(news, 'view_count', current_views + 1)
        db.add(news)
        db.commit()
        db.refresh(news)
    except Exception:
        db.rollback()

    return {
        "id": news.id,
        "title": news.title,
        "description": news.description,
        "news_date": news.news_date,
        "category": news.category,
        "location": news.location,
        "image": news.image,
        "is_published": news.is_published,
        "view_count": getattr(news, 'view_count', 0) or 0
    }

@app.post("/news", response_model=NewsSchema)
def create_news(news: NewsCreate, db: Session = Depends(get_db)):
    db_news = News(**news.dict())
    db.add(db_news)
    db.commit()
    db.refresh(db_news)
    return db_news

@app.put("/news/{news_id}", response_model=NewsSchema)
def update_news(news_id: int, news_update: NewsUpdate, db: Session = Depends(get_db)):
    db_news = db.query(News).filter(News.id == news_id).first()
    if db_news is None:
        raise HTTPException(status_code=404, detail="News not found")

    update_data = news_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(db_news, field, value)
        db.commit()
        db.refresh(db_news)
    return db_news

@app.delete("/news/{news_id}")
def delete_news(news_id: int, db: Session = Depends(get_db)):
    db_news = db.query(News).filter(News.id == news_id).first()
    if db_news is None:
        raise HTTPException(status_code=404, detail="News not found")
    db.delete(db_news)
    db.commit()
    return {"message": "News deleted successfully"}

# Events endpoints
@app.get("/events", response_model=List[dict])
def get_events(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    events = db.query(Event).offset(skip).limit(limit).all()
    result = []
    for e in events:
        # Compter le nombre d'inscrits pour chaque événement
        registration_count = db.query(EventRegistration).filter(EventRegistration.event_id == e.id).count()

        event_data = {
            "id": e.id,
            "name": e.name,
            "description": e.description,
            "start_date": e.event_date,  # Compatibilité avec le frontend
            "end_date": e.event_date,    # Pour l'instant même date
            "event_date": e.event_date,
            "location": e.location,
            "event_type": e.event_type,
            "max_participants": e.max_participants,
            "current_participants": registration_count,  # Nombre réel d'inscrits
            "registration_required": e.registration_required,
            "image": e.image,
            "is_published": e.is_published,
            "view_count": getattr(e, 'view_count', 0) or 0
        }
        result.append(event_data)
    return result

@app.get("/events/{event_id}")
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # Compter le nombre d'inscrits
    registration_count = db.query(EventRegistration).filter(EventRegistration.event_id == event_id).count()

    return {
        "id": event.id,
        "name": event.name,
        "description": event.description,
        "start_date": event.event_date,  # Compatibilité avec le frontend
        "end_date": event.event_date,    # Pour l'instant même date
        "event_date": event.event_date,
        "location": event.location,
        "event_type": event.event_type,
        "max_participants": event.max_participants,
        "current_participants": registration_count,  # Nombre réel d'inscrits
        "registration_required": event.registration_required,
        "image": event.image,
        "is_published": event.is_published,
        "view_count": getattr(event, 'view_count', 0) or 0
    }

@app.post("/events", response_model=EventSchema)
def create_event(event: EventCreate, db: Session = Depends(get_db)):
    db_event = Event(**event.dict())
    db.add(db_event)
    db.commit()
    db.refresh(db_event)
    return db_event

@app.put("/events/{event_id}", response_model=EventSchema)
def update_event(event_id: int, event_update: EventUpdate, db: Session = Depends(get_db)):
    db_event = db.query(Event).filter(Event.id == event_id).first()
    if db_event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    update_data = event_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(db_event, field, value)
        db.commit()
        db.refresh(db_event)
    return db_event

@app.delete("/events/{event_id}")
def delete_event(event_id: int, db: Session = Depends(get_db)):
    db_event = db.query(Event).filter(Event.id == event_id).first()
    if db_event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(db_event)
    db.commit()
    return {"message": "Event deleted successfully"}

# Event registration endpoints
@app.post("/events/{event_id}/register", response_model=EventRegistrationSchema)
def register_for_event(event_id: int, registration: EventRegistrationCreate, db: Session = Depends(get_db)):
    """Inscrire une personne à un événement"""
    # Vérifier que l'événement existe
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # Vérifier que l'événement est publié
    if not event.is_published:
        raise HTTPException(status_code=400, detail="Event is not available for registration")

    # Vérifier si la personne est déjà inscrite
    existing_registration = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.email == registration.email
    ).first()

    if existing_registration:
        raise HTTPException(status_code=400, detail="You are already registered for this event")

    # Vérifier le nombre maximum de participants
    if event.max_participants:
        current_registrations = db.query(EventRegistration).filter(EventRegistration.event_id == event_id).count()
        if current_registrations >= event.max_participants:
            raise HTTPException(status_code=400, detail="Event is full - maximum participants reached")

    # Créer l'inscription
    registration_data = registration.dict()
    registration_data['event_id'] = event_id  # S'assurer que l'event_id est correct

    db_registration = EventRegistration(**registration_data)
    db.add(db_registration)
    db.commit()
    db.refresh(db_registration)

    return db_registration

@app.get("/events/{event_id}/registrations")
def get_event_registrations(event_id: int, db: Session = Depends(get_db)):
    """Récupérer les inscriptions d'un événement (pour l'administration)"""
    # Vérifier que l'événement existe
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # Récupérer toutes les inscriptions
    registrations = db.query(EventRegistration).filter(EventRegistration.event_id == event_id).all()

    return [{
        "id": r.id,
        "first_name": r.first_name,
        "last_name": r.last_name,
        "email": r.email,
        "phone": r.phone,
        "registration_date": r.registration_date
    } for r in registrations]

@app.get("/events/{event_id}/registrations/count")
def get_event_registration_count(event_id: int, db: Session = Depends(get_db)):
    """Récupérer le nombre d'inscrits à un événement"""
    # Vérifier que l'événement existe
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # Compter les inscriptions
    registration_count = db.query(EventRegistration).filter(EventRegistration.event_id == event_id).count()

    return {
        "event_id": event_id,
        "current_participants": registration_count,
        "max_participants": event.max_participants,
        "spots_remaining": (event.max_participants - registration_count) if event.max_participants else None
    }

# Analytics endpoints (use AnalyticsService)


@app.post("/analytics/events/{event_id}/view")
def track_event_view(event_id: int, db: Session = Depends(get_db)):
    """Track a view for an event via AnalyticsService"""
    svc = AnalyticsService(db)
    ok = svc.track_view("event", event_id)
    if not ok:
        # If event not found, return 404 for consistency
        event = db.query(Event).filter(Event.id == event_id).first()
        if event is None:
            raise HTTPException(status_code=404, detail="Event not found")
        raise HTTPException(status_code=500, detail="Failed to track view")

    # Return updated view_count
    event = db.query(Event).filter(Event.id == event_id).first()
    return {"message": "View tracked", "view_count": getattr(event, 'view_count', 0) or 0}


# Keep the old endpoint for backward compatibility
@app.post("/events/{event_id}/view")
def increment_event_views(event_id: int, db: Session = Depends(get_db)):
    """Legacy endpoint - use /analytics/events/{event_id}/view instead"""
    return track_event_view(event_id, db)

# Database stats endpoint
@app.get("/stats")
def get_database_stats(db: Session = Depends(get_db)):
    stats = {
        "users": db.query(User).count(),
        "startups": db.query(Startup).count(),
        "investors": db.query(Investor).count(),
        "news": db.query(News).count(),
        "events": db.query(Event).count(),
        "founders": db.query(Founder).count(),
        "opportunities": db.query(Opportunity).count()
    }
    return stats

# Founders endpoints
@app.get("/founders", response_model=List[dict])
def get_founders(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    founders = db.query(Founder).offset(skip).limit(limit).all()
    return [{"id": f.id, "startup_id": f.startup_id, "name": f.name, "email": f.email, "role": f.role, "bio": f.bio, "linkedin_url": f.linkedin_url} for f in founders]

@app.get("/founders/{founder_id}")
def get_founder(founder_id: int, db: Session = Depends(get_db)):
    founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if founder is None:
        raise HTTPException(status_code=404, detail="Founder not found")
    return {
        "id": founder.id,
        "startup_id": founder.startup_id,
        "name": founder.name,
        "email": founder.email,
        "phone": founder.phone,
        "role": founder.role,
        "bio": founder.bio,
        "linkedin_url": founder.linkedin_url,
        "profile_image": founder.profile_image
    }

@app.get("/startups/{startup_id}/founders")
def get_startup_founders(startup_id: int, db: Session = Depends(get_db)):
    # Vérifier que la startup existe
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Récupérer les fondateurs de cette startup
    founders = db.query(Founder).filter(Founder.startup_id == startup_id).all()
    return [{
        "id": f.id,
        "name": f.name,
        "email": f.email,
        "phone": f.phone,
        "role": f.role,
        "bio": f.bio,
        "linkedin_url": f.linkedin_url,
        "profile_image": f.profile_image
    } for f in founders]

@app.post("/founders", response_model=FounderSchema)
def create_founder(founder: FounderCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    # Vérifier que la startup existe seulement si startup_id est fourni
    if founder.startup_id is not None:
        startup = db.query(Startup).filter(Startup.id == founder.startup_id).first()
        if startup is None:
            raise HTTPException(status_code=404, detail="Startup not found")

    # Vérifier que l'email n'est pas déjà utilisé par un autre fondateur pour la même startup
    if founder.email and founder.startup_id is not None:
        existing_founder = db.query(Founder).filter(
            Founder.email == founder.email,
            Founder.startup_id == founder.startup_id
        ).first()
        if existing_founder:
            raise HTTPException(status_code=400, detail="A founder with this email already exists for this startup")

    db_founder = Founder(**founder.dict())
    db.add(db_founder)
    db.commit()
    db.refresh(db_founder)
    return db_founder

@app.put("/founders/{founder_id}", response_model=FounderSchema)
def update_founder(founder_id: int, founder_update: FounderUpdate, db: Session = Depends(get_db)):
    db_founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if db_founder is None:
        raise HTTPException(status_code=404, detail="Founder not found")

    update_data = founder_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(db_founder, field, value)
        db.commit()
        db.refresh(db_founder)
    return db_founder

@app.delete("/founders/{founder_id}")
def delete_founder(founder_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    db_founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if db_founder is None:
        raise HTTPException(status_code=404, detail="Founder not found")
    db.delete(db_founder)
    db.commit()
    return {"message": "Founder deleted successfully"}

@app.put("/founders/{founder_id}/associate-startup/{startup_id}")
def associate_founder_with_startup(
    founder_id: int,
    startup_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Associate a founder with a startup"""
    # Vérifier que le fondateur existe
    db_founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if db_founder is None:
        raise HTTPException(status_code=404, detail="Founder not found")

    # Vérifier que la startup existe
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if startup is None:
        raise HTTPException(status_code=404, detail="Startup not found")

    # Associer le fondateur à la startup
    setattr(db_founder, 'startup_id', startup_id)
    db.commit()
    db.refresh(db_founder)

    return {"message": "Founder successfully associated with startup", "founder": db_founder}

@app.delete("/founders/{founder_id}/disassociate-startup")
def disassociate_founder_from_startup(
    founder_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Remove association between a founder and their startup"""
    # Vérifier que le fondateur existe
    db_founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if db_founder is None:
        raise HTTPException(status_code=404, detail="Founder not found")

    # Retirer l'association avec la startup
    setattr(db_founder, 'startup_id', None)
    db.commit()
    db.refresh(db_founder)

    return {"message": "Founder successfully disassociated from startup", "founder": db_founder}



# ===== ENDPOINTS POUR LES OPPORTUNITÉS =====

@app.get("/opportunities", response_model=List[dict])
def get_opportunities(
    skip: int = 0,
    limit: int = 100,
    opportunity_type: Optional[str] = None,
    is_active: bool = True,
    db: Session = Depends(get_db)
):
    """Récupère toutes les opportunités avec filtres optionnels"""
    # Utiliser une requête SQL brute pour contourner les problèmes de cache SQLAlchemy
    sql = """
    SELECT o.id, o.title, o.description, o.opportunity_type, o.amount, o.deadline,
           o.contact_name, o.contact_email, o.contact_phone, o.organization, o.location,
           o.requirements, o.website_url, o.application_url, o.is_active, o.is_featured,
           o.view_count, o.created_at, o.updated_at, o.created_by, o.assigned_to,
           COUNT(oa.id) as application_count
    FROM opportunities o
    LEFT JOIN opportunity_applications oa ON o.id = oa.opportunity_id
    WHERE (:is_active IS NULL OR o.is_active = :is_active)
    AND (:opportunity_type IS NULL OR o.opportunity_type = :opportunity_type)
    GROUP BY o.id, o.title, o.description, o.opportunity_type, o.amount, o.deadline,
             o.contact_name, o.contact_email, o.contact_phone, o.organization, o.location,
             o.requirements, o.website_url, o.application_url, o.is_active, o.is_featured,
             o.view_count, o.created_at, o.updated_at, o.created_by, o.assigned_to
    ORDER BY o.created_at DESC
    LIMIT :limit OFFSET :offset
    """

    result = db.execute(
        text(sql),
        {
            "is_active": is_active,
            "opportunity_type": opportunity_type,
            "limit": limit,
            "offset": skip
        }
    )

    opportunities = []
    for row in result:
        opportunities.append({
            "id": row.id,
            "title": row.title,
            "description": row.description,
            "opportunity_type": row.opportunity_type,
            "amount": row.amount,
            "deadline": row.deadline,
            "contact_name": row.contact_name,
            "contact_email": row.contact_email,
            "contact_phone": row.contact_phone,
            "organization": row.organization,
            "location": row.location,
            "requirements": row.requirements,
            "website_url": row.website_url,
            "application_url": row.application_url,
            "is_active": row.is_active,
            "is_featured": row.is_featured,
            "view_count": row.view_count or 0,
            "application_count": row.application_count or 0,
            "created_at": row.created_at,
            "updated_at": row.updated_at,
            "created_by": row.created_by,
            "assigned_to": row.assigned_to
        })

    return opportunities

@app.get("/opportunities/types")
def get_opportunity_types():
    """Retourne les types d'opportunités disponibles"""
    return {
        "opportunity_types": ["funding", "job"]
    }

@app.get("/my-startups")
def get_my_startups(current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    """Retourne les startups associées au fondateur connecté"""
    if current_user.role not in ["founder", "startup"]:
        return []
    # Chercher via plusieurs heuristiques: founder_id, email, nom
    startup_map = {}
    try:
        founder_filters = []
        if current_user.founder_id:
            founder_filters.append(Founder.id == current_user.founder_id)
        founder_filters.append(Founder.email == current_user.email)
        founder_filters.append(Founder.name == current_user.name)

        founders = db.query(Founder).filter(or_(*founder_filters)).all()
        for f in founders:
            if f.startup_id:
                s = db.query(Startup).filter(Startup.id == f.startup_id).first()
                if s:
                    startup_map[s.id] = {
                        "id": s.id,
                        "name": s.name,
                        "website_url": s.website_url
                    }
    except Exception:
        pass
    return list(startup_map.values())
@app.get("/opportunities/featured")
def get_featured_opportunities(limit: int = 10, db: Session = Depends(get_db)):
    """Récupère les opportunités mises en avant"""
    opportunities = db.query(Opportunity).filter(
        Opportunity.is_featured,
        Opportunity.is_active
    ).limit(limit).all()

    return [{
        "id": o.id,
        "title": o.title,
        "description": o.description,
        "opportunity_type": o.opportunity_type,
        "amount": o.amount,
        "deadline": o.deadline,
        "organization": o.organization,
        "location": o.location,
        "view_count": getattr(o, 'view_count', 0) or 0,
        "created_at": o.created_at
    } for o in opportunities]

@app.get("/opportunities/{opportunity_id}")
def get_opportunity(opportunity_id: int, db: Session = Depends(get_db)):
    """Récupère une opportunité spécifique"""
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    # Incrémenter le compteur de vues
    current_views = getattr(opportunity, 'view_count', 0) or 0
    setattr(opportunity, 'view_count', current_views + 1)
    db.commit()

    return {
        "id": opportunity.id,
        "title": opportunity.title,
        "description": opportunity.description,
        "opportunity_type": opportunity.opportunity_type,
        "amount": opportunity.amount,
        "deadline": opportunity.deadline,
        "contact_name": opportunity.contact_name,
        "contact_email": opportunity.contact_email,
        "contact_phone": opportunity.contact_phone,
        "organization": opportunity.organization,
        "location": opportunity.location,
        "requirements": opportunity.requirements,
        "website_url": opportunity.website_url,
        "application_url": opportunity.application_url,
        "is_active": opportunity.is_active,
        "is_featured": opportunity.is_featured,
        "view_count": getattr(opportunity, 'view_count', 0) or 0,
        "created_at": opportunity.created_at,
        "updated_at": opportunity.updated_at,
        "created_by": opportunity.created_by,
        "assigned_to": opportunity.assigned_to
    }

@app.post("/opportunities")
def create_opportunity(
    opportunity: OpportunityCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Crée une nouvelle opportunité"""
    # Automatiquement assigner l'utilisateur actuel comme créateur
    opportunity_data = opportunity.dict()
    opportunity_data['created_by'] = current_user.id

    # Convertir les chaînes vides en None pour éviter les erreurs de base de données
    for key, value in opportunity_data.items():
        if isinstance(value, str) and value.strip() == '':
            opportunity_data[key] = None

    db_opportunity = Opportunity(**opportunity_data)
    db.add(db_opportunity)
    db.commit()
    db.refresh(db_opportunity)

    return {
        "id": db_opportunity.id,
        "title": db_opportunity.title,
        "description": db_opportunity.description,
        "opportunity_type": db_opportunity.opportunity_type,
        "amount": db_opportunity.amount,
        "deadline": db_opportunity.deadline,
        "contact_name": db_opportunity.contact_name,
        "contact_email": db_opportunity.contact_email,
        "contact_phone": db_opportunity.contact_phone,
        "organization": db_opportunity.organization,
        "location": db_opportunity.location,
        "requirements": db_opportunity.requirements,
        "website_url": db_opportunity.website_url,
        "application_url": db_opportunity.application_url,
        "is_active": db_opportunity.is_active,
        "is_featured": db_opportunity.is_featured,
        "view_count": getattr(db_opportunity, 'view_count', 0) or 0,
        "created_at": db_opportunity.created_at,
        "updated_at": db_opportunity.updated_at,
        "created_by": db_opportunity.created_by,
        "assigned_to": db_opportunity.assigned_to
    }

@app.put("/opportunities/{opportunity_id}")
def update_opportunity(
    opportunity_id: int,
    opportunity_update: OpportunityUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Met à jour une opportunité"""
    db_opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if db_opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    # Vérifier les permissions (seul le créateur ou un admin peut modifier)
    if db_opportunity.created_by != current_user.id and current_user.role not in ["admin", "partner"]:
        raise HTTPException(status_code=403, detail="Not authorized to update this opportunity")

    update_data = opportunity_update.dict(exclude_unset=True)
    if update_data:
        # Convertir les chaînes vides en None pour éviter les erreurs de base de données
        for key, value in update_data.items():
            if isinstance(value, str) and value.strip() == '':
                update_data[key] = None

        for field, value in update_data.items():
            setattr(db_opportunity, field, value)
        db.commit()
        db.refresh(db_opportunity)

    return {
        "id": db_opportunity.id,
        "title": db_opportunity.title,
        "description": db_opportunity.description,
        "opportunity_type": db_opportunity.opportunity_type,
        "amount": db_opportunity.amount,
        "deadline": db_opportunity.deadline,
        "contact_name": db_opportunity.contact_name,
        "contact_email": db_opportunity.contact_email,
        "contact_phone": db_opportunity.contact_phone,
        "organization": db_opportunity.organization,
        "location": db_opportunity.location,
        "requirements": db_opportunity.requirements,
        "website_url": db_opportunity.website_url,
        "application_url": db_opportunity.application_url,
        "is_active": db_opportunity.is_active,
        "is_featured": db_opportunity.is_featured,
        "view_count": getattr(db_opportunity, 'view_count', 0) or 0,
        "created_at": db_opportunity.created_at,
        "updated_at": db_opportunity.updated_at,
        "created_by": db_opportunity.created_by,
        "assigned_to": db_opportunity.assigned_to
    }

@app.delete("/opportunities/{opportunity_id}")
def delete_opportunity(
    opportunity_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):

    db_opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if db_opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    # Vérifier les permissions (seul le créateur ou un admin peut supprimer)
    if db_opportunity.created_by != current_user.id and current_user.role not in ["admin", "partner"]:
        raise HTTPException(status_code=403, detail="Not authorized to delete this opportunity")

    db.delete(db_opportunity)
    db.commit()
    return {"message": "Opportunity deleted successfully"}


# ===== ENDPOINTS POUR LES CANDIDATURES AUX OPPORTUNITÉS =====

@app.get("/opportunities/{opportunity_id}/applications")
def get_opportunity_applications(
    opportunity_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère les candidatures pour une opportunité spécifique (admin/créateur seulement)"""
    # Vérifier que l'opportunité existe
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    # Vérifier les permissions (seul le créateur ou un admin peut voir les candidatures)
    if opportunity.created_by != current_user.id and current_user.role not in ["admin", "partner"]:
        raise HTTPException(status_code=403, detail="Not authorized to view applications for this opportunity")

    applications = db.query(OpportunityApplication).filter(
        OpportunityApplication.opportunity_id == opportunity_id
    ).order_by(OpportunityApplication.application_date.desc()).all()

    return applications

@app.post("/opportunities/{opportunity_id}/applications")
def create_opportunity_application(
    opportunity_id: int,
    application: OpportunityApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user) # Optionnel pour permettre candidatures anonymes
):
    """Crée une nouvelle candidature pour une opportunité"""
    # Vérifier que l'opportunité existe et est active
    opportunity = db.query(Opportunity).filter(
        Opportunity.id == opportunity_id,
        Opportunity.is_active
    ).first()
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found or inactive")

    # Vérifier que l'utilisateur n'a pas déjà candidaté
    existing_application = db.query(OpportunityApplication).filter(
        OpportunityApplication.opportunity_id == opportunity_id,
        OpportunityApplication.email == application.email
    ).first()
    if existing_application:
        raise HTTPException(status_code=409, detail="You have already applied for this opportunity")

    # Créer la candidature
    application_data = application.dict()
    application_data['opportunity_id'] = opportunity_id
    if current_user:
        application_data['applicant_id'] = current_user.id

    db_application = OpportunityApplication(**application_data)
    db.add(db_application)
    db.commit()
    db.refresh(db_application)

    return db_application

class SimpleApplicationRequest(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    company: Optional[str] = None
    motivation_letter: Optional[str] = None
    cv_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    experience: Optional[str] = None
    pitch_deck_url: Optional[str] = None

@app.post("/opportunities/{opportunity_id}/apply")
def submit_opportunity_application(
    opportunity_id: int,
    application: SimpleApplicationRequest,
    db: Session = Depends(get_db)
):
    """Crée une candidature anonyme pour une opportunité"""
    # Vérifier que l'opportunité existe et est active
    opportunity = db.query(Opportunity).filter(
        Opportunity.id == opportunity_id,
        Opportunity.is_active
    ).first()
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found or inactive")

    # Vérifier que l'email n'a pas déjà candidaté
    existing_application = db.query(OpportunityApplication).filter(
        OpportunityApplication.opportunity_id == opportunity_id,
        OpportunityApplication.email == application.email
    ).first()
    if existing_application:
        raise HTTPException(status_code=409, detail="This email has already applied for this opportunity")

    # Créer la candidature
    application_data = {
        'opportunity_id': opportunity_id,
        'first_name': application.first_name,
        'last_name': application.last_name,
        'email': application.email,
        'phone': application.phone,
        'company': application.company,
        'motivation_letter': application.motivation_letter,
        'cv_url': application.cv_url,
        'portfolio_url': application.portfolio_url,
        'experience': application.experience,
        'pitch_deck_url': application.pitch_deck_url
    }

    db_application = OpportunityApplication(**application_data)
    db.add(db_application)
    db.commit()
    db.refresh(db_application)

    return db_application

@app.put("/opportunity-applications/{application_id}")
def update_opportunity_application(
    application_id: int,
    application_update: OpportunityApplicationUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Met à jour le statut d'une candidature (admin/créateur seulement)"""
    # Récupérer la candidature
    db_application = db.query(OpportunityApplication).filter(
        OpportunityApplication.id == application_id
    ).first()
    if db_application is None:
        raise HTTPException(status_code=404, detail="Application not found")

    # Vérifier que l'opportunité existe
    opportunity = db.query(Opportunity).filter(
        Opportunity.id == db_application.opportunity_id
    ).first()
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Related opportunity not found")

    # Vérifier les permissions
    if opportunity.created_by != current_user.id and current_user.role not in ["admin", "partner"]:
        raise HTTPException(status_code=403, detail="Not authorized to update this application")

    # Mettre à jour la candidature
    update_data = application_update.dict(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(db_application, field, value)

        # Marquer comme révisé
        if 'status' in update_data and update_data['status'] != 'pending':
            setattr(db_application, 'reviewed_at', datetime.now())
            setattr(db_application, 'reviewed_by', current_user.id)

        db.commit()
        db.refresh(db_application)

    return db_application

@app.get("/my-applications", response_model=List[dict])
def get_my_applications(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère les candidatures de l'utilisateur connecté"""
    applications = db.query(OpportunityApplication).filter(
        OpportunityApplication.applicant_id == current_user.id
    ).order_by(OpportunityApplication.application_date.desc()).all()

    result = []
    for app in applications:
        opportunity = db.query(Opportunity).filter(Opportunity.id == app.opportunity_id).first()
        result.append({
            "id": app.id,
            "opportunity_id": app.opportunity_id,
            "opportunity_title": opportunity.title if opportunity else "Unknown",
            "opportunity_organization": opportunity.organization if opportunity else None,
            "status": app.status,
            "application_date": app.application_date,
            "reviewed_at": app.reviewed_at,
            "first_name": app.first_name,
            "last_name": app.last_name,
            "email": app.email,
            "company": app.company
        })

    return result

@app.get("/my-applied-opportunities")
def get_my_applied_opportunities(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère les IDs des opportunités auxquelles l'utilisateur a candidaté"""
    applications = db.query(OpportunityApplication).filter(
        OpportunityApplication.applicant_id == current_user.id
    ).all()

    applied_opportunity_ids = [app.opportunity_id for app in applications]
    return {"applied_opportunity_ids": applied_opportunity_ids}


# ===== FONCTIONS UTILITAIRES POUR LES ASSOCIATIONS =====

def ensure_user_associations(current_user: User, db: Session):
    """Assure que l'utilisateur a les bonnes associations founder_id ou investor_id"""
    if current_user.role in ["startup", "founder"] and not current_user.founder_id:
        # Chercher un fondateur existant par email/nom
        founder = db.query(Founder).filter(
            (Founder.email == current_user.email) |
            (Founder.name == current_user.name)
        ).first()

        if founder:
            # Associer l'utilisateur au fondateur existant
            current_user.founder_id = founder.id
            db.commit()
        else:
            # Chercher une startup qui pourrait correspondre
            startup = db.query(Startup).filter(
                (Startup.email == current_user.email) |
                (Startup.name.ilike(f"%{current_user.name}%"))
            ).first()

            if startup:
                # Créer un fondateur pour cette startup
                founder_data = {
                    "startup_id": startup.id,
                    "name": current_user.name,
                    "email": current_user.email,
                    "role": "Founder"
                }
                new_founder = Founder(**founder_data)
                db.add(new_founder)
                db.commit()
                db.refresh(new_founder)

                # Associer l'utilisateur au fondateur
                current_user.founder_id = new_founder.id
                db.commit()

    elif current_user.role == "investor" and not current_user.investor_id:
        # Chercher un investisseur existant par email/nom
        investor = db.query(Investor).filter(
            (Investor.email == current_user.email) |
            (Investor.name.ilike(f"%{current_user.name}%"))
        ).first()

        if investor:
            # Associer l'utilisateur à l'investisseur existant
            current_user.investor_id = investor.id
            db.commit()

# ===== ENDPOINTS POUR LE SYSTÈME DE CHAT =====

@app.get("/messages/recent")
def get_recent_messages(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère les messages récents de l'utilisateur connecté"""
    # S'assurer que l'utilisateur a les bonnes associations
    ensure_user_associations(current_user, db)

    recent_messages = []

    if current_user.role in ["startup", "founder"] and current_user.founder_id:
        founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
        if founder and founder.startup_id:
            # Récupérer les conversations de cette startup
            conversations = db.query(Conversation).filter(
                Conversation.startup_id == founder.startup_id
            ).all()

            conversation_ids = [conv.id for conv in conversations]
            if conversation_ids:
                # Récupérer les 10 derniers messages de ces conversations
                messages = db.query(ChatMessage).filter(
                    ChatMessage.conversation_id.in_(conversation_ids)
                ).order_by(ChatMessage.created_at.desc()).limit(10).all()

                for msg in messages:
                    sender = db.query(User).filter(User.id == msg.sender_id).first()
                    conversation = db.query(Conversation).filter(Conversation.id == msg.conversation_id).first()
                    startup = db.query(Startup).filter(Startup.id == conversation.startup_id).first() if conversation else None
                    investor = db.query(Investor).filter(Investor.id == conversation.investor_id).first() if conversation else None

                    recent_messages.append({
                        "id": msg.id,
                        "content": msg.content,
                        "sender_name": sender.name if sender else "Unknown",
                        "sender_role": sender.role if sender else "unknown",
                        "created_at": msg.created_at,
                        "conversation_id": msg.conversation_id,
                        "startup_name": startup.name if startup else None,
                        "investor_name": investor.name if investor else None
                    })

    elif current_user.role == "investor" and current_user.investor_id:
        # Récupérer les conversations de cet investisseur
        conversations = db.query(Conversation).filter(
            Conversation.investor_id == current_user.investor_id
        ).all()

        conversation_ids = [conv.id for conv in conversations]
        if conversation_ids:
            # Récupérer les 10 derniers messages de ces conversations
            messages = db.query(ChatMessage).filter(
                ChatMessage.conversation_id.in_(conversation_ids)
            ).order_by(ChatMessage.created_at.desc()).limit(10).all()

            for msg in messages:
                sender = db.query(User).filter(User.id == msg.sender_id).first()
                conversation = db.query(Conversation).filter(Conversation.id == msg.conversation_id).first()
                startup = db.query(Startup).filter(Startup.id == conversation.startup_id).first() if conversation else None
                investor = db.query(Investor).filter(Investor.id == conversation.investor_id).first() if conversation else None

                recent_messages.append({
                    "id": msg.id,
                    "content": msg.content,
                    "sender_name": sender.name if sender else "Unknown",
                    "sender_role": sender.role if sender else "unknown",
                    "created_at": msg.created_at,
                    "conversation_id": msg.conversation_id,
                    "startup_name": startup.name if startup else None,
                    "investor_name": investor.name if investor else None
                })

    return recent_messages

@app.get("/conversations", response_model=List[ConversationSchema])
def get_conversations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère toutes les conversations de l'utilisateur connecté"""
    # S'assurer que l'utilisateur a les bonnes associations
    ensure_user_associations(current_user, db)

    conversations = []

    if current_user.role in ["startup", "founder"] and current_user.founder_id:
        # Récupérer la startup associée à ce fondateur
        founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
        if founder and founder.startup_id:
            conversations_query = db.query(Conversation).filter(
                Conversation.startup_id == founder.startup_id
            ).order_by(Conversation.updated_at.desc())
        else:
            conversations_query = db.query(Conversation).filter(
                Conversation.startup_id == -1  # No results
            )
    elif current_user.role == "investor" and current_user.investor_id:
        # Récupérer les conversations de l'investisseur
        conversations_query = db.query(Conversation).filter(
            Conversation.investor_id == current_user.investor_id
        ).order_by(Conversation.updated_at.desc())
    else:
        raise HTTPException(status_code=403, detail="Accès non autorisé")

    for conv in conversations_query.all():
        # Récupérer les informations de la startup et de l'investisseur
        startup = db.query(Startup).filter(Startup.id == conv.startup_id).first()
        investor = db.query(Investor).filter(Investor.id == conv.investor_id).first()

        # Récupérer le dernier message
        last_message = db.query(ChatMessage).filter(
            ChatMessage.conversation_id == conv.id
        ).order_by(ChatMessage.created_at.desc()).first()

        # Compter les messages non lus
        unread_count = db.query(ChatMessage).filter(
            ChatMessage.conversation_id == conv.id,
            ChatMessage.sender_id != current_user.id,
            ~ChatMessage.is_read
        ).count()

        conversation_data = {
            "id": conv.id,
            "startup_id": conv.startup_id,
            "investor_id": conv.investor_id,
            "subject": conv.subject,
            "is_active": conv.is_active,
            "created_at": conv.created_at,
            "updated_at": conv.updated_at,
            "startup_name": startup.name if startup else None,
            "investor_name": investor.name if investor else None,
            "last_message": last_message.content if last_message else None,
            "last_message_at": last_message.created_at if last_message else None,
            "unread_count": unread_count
        }
        conversations.append(conversation_data)

    return conversations

@app.post("/conversations", response_model=ConversationSchema)
def create_conversation(
    conversation: ConversationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Crée une nouvelle conversation entre une startup et un investisseur"""
    # Vérifier que l'utilisateur a le droit de créer cette conversation
    if current_user.role not in ["startup", "investor"]:
        raise HTTPException(status_code=403, detail="Seuls les startups et investisseurs peuvent créer des conversations")

    # Vérifier que la startup et l'investisseur existent
    startup = db.query(Startup).filter(Startup.id == conversation.startup_id).first()
    investor = db.query(Investor).filter(Investor.id == conversation.investor_id).first()

    if not startup:
        raise HTTPException(status_code=404, detail="Startup non trouvée")
    if not investor:
        raise HTTPException(status_code=404, detail="Investisseur non trouvé")

    # Vérifier qu'une conversation n'existe pas déjà
    existing_conversation = db.query(Conversation).filter(
        Conversation.startup_id == conversation.startup_id,
        Conversation.investor_id == conversation.investor_id
    ).first()

    if existing_conversation:
        raise HTTPException(status_code=400, detail="Une conversation existe déjà entre cette startup et cet investisseur")

    # Créer la conversation
    db_conversation = Conversation(**conversation.dict())
    db.add(db_conversation)
    db.commit()
    db.refresh(db_conversation)

    return {
        "id": db_conversation.id,
        "startup_id": db_conversation.startup_id,
        "investor_id": db_conversation.investor_id,
        "subject": db_conversation.subject,
        "is_active": db_conversation.is_active,
        "created_at": db_conversation.created_at,
        "updated_at": db_conversation.updated_at,
        "startup_name": startup.name,
        "investor_name": investor.name,
        "last_message": None,
        "last_message_at": None,
        "unread_count": 0
    }

@app.get("/conversations/{conversation_id}", response_model=ConversationWithMessages)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère une conversation spécifique avec ses messages"""
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation non trouvée")

    # S'assurer que l'utilisateur a les bonnes associations
    ensure_user_associations(current_user, db)

    # Vérifier que l'utilisateur a accès à cette conversation
    has_access = False
    if current_user.role in ["startup", "founder"] and current_user.founder_id:
        founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
        if founder and founder.startup_id == conversation.startup_id:
            has_access = True
    elif current_user.role == "investor" and current_user.investor_id == conversation.investor_id:
        has_access = True

    if not has_access:
        raise HTTPException(status_code=403, detail="Accès non autorisé à cette conversation")

    # Récupérer les messages
    messages = db.query(ChatMessage).filter(
        ChatMessage.conversation_id == conversation_id
    ).order_by(ChatMessage.created_at.asc()).all()

    # Récupérer les informations de la startup et de l'investisseur
    startup = db.query(Startup).filter(Startup.id == conversation.startup_id).first()
    investor = db.query(Investor).filter(Investor.id == conversation.investor_id).first()

    # Formater les messages avec les informations de l'expéditeur
    formatted_messages = []
    for msg in messages:
        sender = db.query(User).filter(User.id == msg.sender_id).first()
        formatted_messages.append({
            "id": msg.id,
            "conversation_id": msg.conversation_id,
            "content": msg.content,
            "message_type": msg.message_type,
            "sender_id": msg.sender_id,
            "is_read": msg.is_read,
            "read_at": msg.read_at,
            "created_at": msg.created_at,
            "sender_name": sender.name if sender else None,
            "sender_role": sender.role if sender else None
        })

    return {
        "id": conversation.id,
        "startup_id": conversation.startup_id,
        "investor_id": conversation.investor_id,
        "subject": conversation.subject,
        "is_active": conversation.is_active,
        "created_at": conversation.created_at,
        "updated_at": conversation.updated_at,
        "startup_name": startup.name if startup else None,
        "investor_name": investor.name if investor else None,
        "last_message": None,
        "last_message_at": None,
        "unread_count": 0,
        "messages": formatted_messages
    }

@app.post("/conversations/{conversation_id}/messages", response_model=ChatMessageSchema)
def send_message(
    conversation_id: int,
    message: ChatMessageSend,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Envoie un message dans une conversation"""
    # Vérifier que la conversation existe
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation non trouvée")

    # S'assurer que l'utilisateur a les bonnes associations
    ensure_user_associations(current_user, db)

    # Vérifier que l'utilisateur a accès à cette conversation
    has_access = False
    if current_user.role in ["startup", "founder"] and current_user.founder_id:
        founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
        if founder and founder.startup_id == conversation.startup_id:
            has_access = True
    elif current_user.role == "investor" and current_user.investor_id == conversation.investor_id:
        has_access = True

    if not has_access:
        raise HTTPException(status_code=403, detail="Accès non autorisé à cette conversation")

    # Créer le message
    db_message = ChatMessage(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=message.content,
        message_type=message.message_type
    )
    db.add(db_message)

    # Mettre à jour la conversation
    setattr(conversation, 'updated_at', datetime.utcnow())

    db.commit()
    db.refresh(db_message)

    return {
        "id": db_message.id,
        "conversation_id": db_message.conversation_id,
        "content": db_message.content,
        "message_type": db_message.message_type,
        "sender_id": db_message.sender_id,
        "is_read": db_message.is_read,
        "read_at": db_message.read_at,
        "created_at": db_message.created_at,
        "sender_name": current_user.name,
        "sender_role": current_user.role
    }

@app.put("/conversations/{conversation_id}/messages/{message_id}/read")
def mark_message_as_read(
    conversation_id: int,
    message_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Marque un message comme lu"""
    # Vérifier que la conversation existe
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation non trouvée")

    # S'assurer que l'utilisateur a les bonnes associations
    ensure_user_associations(current_user, db)

    # Vérifier que l'utilisateur a accès à cette conversation
    has_access = False
    if current_user.role in ["startup", "founder"] and current_user.founder_id:
        founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
        if founder and founder.startup_id == conversation.startup_id:
            has_access = True
    elif current_user.role == "investor" and current_user.investor_id == conversation.investor_id:
        has_access = True

    if not has_access:
        raise HTTPException(status_code=403, detail="Accès non autorisé à cette conversation")

    # Récupérer le message
    message = db.query(ChatMessage).filter(
        ChatMessage.id == message_id,
        ChatMessage.conversation_id == conversation_id
    ).first()

    if not message:
        raise HTTPException(status_code=404, detail="Message non trouvé")

    # Marquer comme lu
    setattr(message, 'is_read', True)
    setattr(message, 'read_at', datetime.utcnow())
    db.commit()

    return {"message": "Message marqué comme lu"}

@app.put("/conversations/{conversation_id}/read-all")
def mark_all_messages_as_read(
    conversation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Marque tous les messages d'une conversation comme lus"""
    # Vérifier que la conversation existe
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation non trouvée")

    # S'assurer que l'utilisateur a les bonnes associations
    ensure_user_associations(current_user, db)

    # Vérifier que l'utilisateur a accès à cette conversation
    has_access = False
    if current_user.role in ["startup", "founder"] and current_user.founder_id:
        founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
        if founder and founder.startup_id == conversation.startup_id:
            has_access = True
    elif current_user.role == "investor" and current_user.investor_id == conversation.investor_id:
        has_access = True

    if not has_access:
        raise HTTPException(status_code=403, detail="Accès non autorisé à cette conversation")

    # Marquer tous les messages non lus comme lus
    db.query(ChatMessage).filter(
        ChatMessage.conversation_id == conversation_id,
        ChatMessage.sender_id != current_user.id,
        ~ChatMessage.is_read
    ).update({
        "is_read": True,
        "read_at": datetime.utcnow()
    })

    db.commit()

    return {"message": "Tous les messages ont été marqués comme lus"}

@app.post("/fix-founder-associations")
def fix_founder_associations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Associe automatiquement les utilisateurs fondateurs à leurs entrées dans la table founders"""
    if current_user.role not in ["admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    # Récupérer tous les utilisateurs fondateurs sans founder_id
    users_without_founder_id = db.query(User).filter(
        User.role == "founder",
        User.founder_id.is_(None)
    ).all()

    fixed_count = 0
    for user in users_without_founder_id:
        # Chercher un fondateur correspondant par nom
        matching_founder = db.query(Founder).filter(
            Founder.name == user.name,
            Founder.email.is_(None)  # Les fondateurs sans email (importés)
        ).first()

        if matching_founder:
            user.founder_id = matching_founder.id
            db.add(user)
            fixed_count += 1

    db.commit()

    return {
        "message": f"Fixed {fixed_count} founder associations",
        "fixed_count": fixed_count
    }

@app.get("/debug-user-associations")
def debug_user_associations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Debug les associations utilisateur/fondateur pour l'utilisateur connecté"""
    user_info = {
        "user_id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "founder_id": current_user.founder_id,
        "investor_id": current_user.investor_id
    }

    # Si c'est un fondateur, chercher les correspondances possibles
    if current_user.role == "founder":
        matching_founders = db.query(Founder).filter(
            Founder.name == current_user.name
        ).all()

        user_info["potential_founders"] = [{
            "id": f.id,
            "startup_id": f.startup_id,
            "name": f.name,
            "email": f.email
        } for f in matching_founders]

        # Si il a un founder_id, récupérer les infos
        if current_user.founder_id:
            founder = db.query(Founder).filter(Founder.id == current_user.founder_id).first()
            if founder:
                user_info["associated_founder"] = {
                    "id": founder.id,
                    "startup_id": founder.startup_id,
                    "name": founder.name,
                    "email": founder.email
                }

                # Récupérer les conversations de cette startup
                conversations = db.query(Conversation).filter(
                    Conversation.startup_id == founder.startup_id
                ).all()

                user_info["conversations"] = [{
                    "id": c.id,
                    "startup_id": c.startup_id,
                    "investor_id": c.investor_id,
                    "subject": c.subject
                } for c in conversations]

    return user_info

@app.get("/my-investments")
def get_my_investments(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère la liste des projets dans lesquels l'utilisateur a investi"""
    if current_user.role != "investor" or not current_user.investor_id:
        raise HTTPException(status_code=403, detail="Only investors can access this endpoint")

    # Récupérer les liens d'investissement
    investment_links = db.query(StartupInvestor).filter(
        StartupInvestor.investor_id == current_user.investor_id
    ).all()

    investments = []
    for link in investment_links:
        # Récupérer la startup
        startup = db.query(Startup).filter(Startup.id == link.startup_id).first()
        if startup:
            # Récupérer la conversation associée
            conversation = db.query(Conversation).filter(
                Conversation.startup_id == startup.id,
                Conversation.investor_id == current_user.investor_id
            ).first()

            # Récupérer les fondateurs
            founders = db.query(Founder).filter(Founder.startup_id == startup.id).all()
            founders_data = [{"name": f.name, "role": f.role} for f in founders]

            investment_data = {
                "startup_id": startup.id,
                "startup_name": startup.name,
                "startup_description": startup.description,
                "startup_sector": startup.sector,
                "startup_maturity": startup.maturity,
                "startup_logo": startup.logo,
                "investment_date": link.created_at,
                "conversation_id": conversation.id if conversation else None,
                "founders": founders_data
            }
            investments.append(investment_data)

    return investments

@app.get("/investor/dashboard-stats")
def get_investor_dashboard_stats(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Récupère les statistiques pour le dashboard investisseur"""
    if current_user.role != "investor" or not current_user.investor_id:
        raise HTTPException(status_code=403, detail="Only investors can access this endpoint")

    # Compter les investissements
    investments_count = db.query(StartupInvestor).filter(
        StartupInvestor.investor_id == current_user.investor_id
    ).count()

    # Compter les conversations actives
    conversations_count = db.query(Conversation).filter(
        Conversation.investor_id == current_user.investor_id,
        Conversation.is_active
    ).count()

    # Compter les opportunités disponibles
    opportunities_count = db.query(Opportunity).filter(
        Opportunity.is_active
    ).count()

    # Calculer la valeur du portfolio (pour l'instant 0, peut être étendue plus tard)
    portfolio_value = 0

    return {
        "portfolio_value": portfolio_value,
        "investments_count": investments_count,
        "connections_count": conversations_count,
        "opportunities_count": opportunities_count
    }

@app.post("/associate-founder")
def associate_founder(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Permet à un utilisateur fondateur de s'associer automatiquement à son profil fondateur"""
    if current_user.role != "founder":
        raise HTTPException(status_code=403, detail="Only founders can use this endpoint")

    if current_user.founder_id:
        raise HTTPException(status_code=400, detail="User already associated with a founder profile")

    # Chercher un fondateur correspondant par nom
    matching_founder = db.query(Founder).filter(
        Founder.name == current_user.name,
        Founder.email.is_(None)  # Les fondateurs sans email (importés)
    ).first()

    if not matching_founder:
        # Si aucun fondateur trouvé, chercher par email exact
        matching_founder = db.query(Founder).filter(
            Founder.email == current_user.email
        ).first()

    if not matching_founder:
        # Si toujours aucun fondateur trouvé, créer un profil fondateur minimal
        # et une startup associée
        startup = Startup(
            name=f"{current_user.name}'s Startup",
            email=current_user.email,
            description="Auto-generated startup profile"
        )
        db.add(startup)
        db.commit()
        db.refresh(startup)

        matching_founder = Founder(
            startup_id=startup.id,
            name=current_user.name,
            email=current_user.email,
            role="Founder"
        )
        db.add(matching_founder)
        db.commit()
        db.refresh(matching_founder)

    # Associer l'utilisateur au fondateur
    current_user.founder_id = matching_founder.id
    db.add(current_user)
    db.commit()

    # Récupérer la startup associée
    associated_startup = db.query(Startup).filter(Startup.id == matching_founder.startup_id).first()

    return {
        "message": "Successfully associated with founder profile",
        "founder_id": matching_founder.id,
        "startup_id": matching_founder.startup_id,
        "startup_name": associated_startup.name if associated_startup else None
    }

# ===== ENDPOINTS POUR LES DÉTAILS UTILISATEUR =====

@app.get("/users/{user_id}/profile")
def get_user_profile(user_id: int, db: Session = Depends(get_db)):
    """Récupère le profil complet d'un utilisateur avec ses détails selon son rôle"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    profile_data = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "profile_image": user.profile_image,
        "created_at": user.created_at,
        "last_login": user.last_login
    }

    # Si c'est un founder, récupérer ses startups
    if user.role == "founder" and user.founder_id:
        founder = db.query(Founder).filter(Founder.id == user.founder_id).first()
        if founder:
            startup = db.query(Startup).filter(Startup.id == founder.startup_id).first()
            profile_data["founder_details"] = {
                "id": founder.id,
                "bio": founder.bio,
                "linkedin_url": founder.linkedin_url,
                "role_in_startup": founder.role,
                "startup": {
                    "id": startup.id,
                    "name": startup.name,
                    "description": startup.description,
                    "sector": startup.sector,
                    "address": startup.address,
                    "website_url": startup.website_url,
                    "maturity": startup.maturity,
                    "project_status": startup.project_status,
                    "logo": startup.logo,
                    "email": startup.email,
                    "phone": startup.phone,
                    "social_media_url": startup.social_media_url,
                    "needs": startup.needs,
                    "created_at": startup.created_at
                } if startup else None
            }

    # Si c'est un investor, récupérer ses investissements
    elif user.role == "investor" and user.investor_id:
        investor = db.query(Investor).filter(Investor.id == user.investor_id).first()
        if investor:
            # Récupérer tous les investissements
            investments = db.query(StartupInvestor).filter(
                StartupInvestor.investor_id == investor.id
            ).all()

            invested_startups = []
            for investment in investments:
                startup = db.query(Startup).filter(Startup.id == investment.startup_id).first()
                if startup:
                    invested_startups.append({
                        "id": startup.id,
                        "name": startup.name,
                        "description": startup.description,
                        "sector": startup.sector,
                        "address": startup.address,
                        "maturity": startup.maturity,
                        "project_status": startup.project_status,
                        "logo": startup.logo,
                        "website_url": startup.website_url,
                        "investment_date": investment.created_at
                    })

            profile_data["investor_details"] = {
                "id": investor.id,
                "investor_type": investor.investor_type,
                "investment_focus": investor.investment_focus,
                "description": investor.description,
                "legal_status": investor.legal_status,
                "address": investor.address,
                "phone": investor.phone,
                "total_investments": len(invested_startups),
                "invested_startups": invested_startups
            }

    return profile_data

if __name__ == "__main__":
    host = os.getenv("UVICORN_HOST", "127.0.0.1")
    port = int(os.getenv("UVICORN_PORT", "9000"))
    uvicorn.run(app, host=host, port=port)
