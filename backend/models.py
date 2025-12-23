from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, ForeignKey, Date, UniqueConstraint
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="visitor")
    founder_id = Column(Integer)
    investor_id = Column(Integer)
    partner_id = Column(Integer)
    profile_image = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())
    last_login = Column(DateTime)
    # Champs pour la réinitialisation de mot de passe
    reset_token = Column(String(255), nullable=True)
    reset_token_expires = Column(DateTime, nullable=True)

class Startup(Base):
    __tablename__ = "startups"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    legal_status = Column(String(100))
    address = Column(Text)
    email = Column(String(255), unique=True, nullable=False)
    phone = Column(String(50))
    description = Column(Text)
    website_url = Column(String(500))
    social_media_url = Column(String(500))
    project_status = Column(String(100))
    needs = Column(Text)
    sector = Column(String(100))
    maturity = Column(String(100))
    is_featured = Column(Boolean, default=False)
    logo = Column(Text)
    website_view_count = Column(Integer, default=0)  # Compteur de clics sur le site web
    view_count = Column(Integer, default=0)  # Compteur de vues du site web dans l'application
    social_view_count = Column(Integer, default=0)  # Compteur de clics sur les réseaux sociaux
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())
    
    # Relationship to founders
    founders = relationship("Founder", back_populates="startup")

class Founder(Base):
    __tablename__ = "founders"
    
    id = Column(Integer, primary_key=True, index=True)
    startup_id = Column(Integer, ForeignKey("startups.id"), nullable=True)  # Permet NULL
    name = Column(String(255), nullable=False)
    email = Column(String(255))
    phone = Column(String(50))
    role = Column(String(100))
    bio = Column(Text)
    linkedin_url = Column(String(500))
    profile_image = Column(Text)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())
    
    # Relationship to startup
    startup = relationship("Startup", back_populates="founders")

class Investor(Base):
    __tablename__ = "investors"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    legal_status = Column(String(100))
    address = Column(Text)
    email = Column(String(255), unique=True, nullable=False)
    phone = Column(String(50))
    description = Column(Text)
    investor_type = Column(String(100))
    investment_focus = Column(Text)
    logo = Column(Text)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())

class StartupInvestor(Base):
    __tablename__ = "startup_investors"

    id = Column(Integer, primary_key=True, index=True)
    startup_id = Column(Integer, ForeignKey("startups.id"), nullable=False)
    investor_id = Column(Integer, ForeignKey("investors.id"), nullable=False)
    created_at = Column(DateTime, default=func.current_timestamp())

    __table_args__ = (
        UniqueConstraint('startup_id', 'investor_id', name='uq_startup_investor'),
    )

class News(Base):
    __tablename__ = "news"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text)
    news_date = Column(Date)
    location = Column(String(255))
    category = Column(String(100))
    startup_id = Column(Integer, ForeignKey("startups.id"))
    author_id = Column(Integer, ForeignKey("users.id"))
    image = Column(Text)
    is_published = Column(Boolean, default=True)
    view_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())

class Event(Base):
    __tablename__ = "events"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    event_date = Column(DateTime)  # Une seule date pour l'événement
    location = Column(String(255))
    event_type = Column(String(100))
    target_audience = Column(String(255))
    max_participants = Column(Integer)
    current_participants = Column(Integer, default=0)
    registration_required = Column(Boolean, default=False)
    registration_url = Column(String(500))
    image = Column(Text)
    is_published = Column(Boolean, default=True)
    view_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(Integer, primary_key=True, index=True)
    startup_id = Column(Integer, ForeignKey("startups.id"), nullable=False)
    investor_id = Column(Integer, ForeignKey("investors.id"), nullable=False)
    subject = Column(String(255))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())
    
    # Relations
    startup = relationship("Startup", foreign_keys=[startup_id])
    investor = relationship("Investor", foreign_keys=[investor_id])
    messages = relationship("ChatMessage", back_populates="conversation", cascade="all, delete-orphan")

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    message_type = Column(String(20), default="text")  # text, image, file, etc.
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime)
    created_at = Column(DateTime, default=func.current_timestamp())

    # Relations
    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id])

class Opportunity(Base):
    __tablename__ = "opportunities"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    opportunity_type = Column(String(50), nullable=False)  # job, funding
    category = Column(String(100), default=None)  # Optionnel pour compatibilité - sera NULL pour tous les nouveaux enregistrements
    amount = Column(String(100))  # funding amount or budget range
    deadline = Column(DateTime)
    contact_name = Column(String(255))
    contact_email = Column(String(255))
    contact_phone = Column(String(50))
    organization = Column(String(255))  # funding organization or client
    startup_id = Column(Integer, ForeignKey("startups.id"), nullable=True)
    location = Column(String(255))
    requirements = Column(Text)  # eligibility requirements or project specifications
    website_url = Column(String(500))
    application_url = Column(String(500))
    is_active = Column(Boolean, default=True)
    is_featured = Column(Boolean, default=False)
    view_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.current_timestamp())
    updated_at = Column(DateTime, default=func.current_timestamp(), onupdate=func.current_timestamp())

    # Optional foreign keys for internal tracking
    created_by = Column(Integer, ForeignKey("users.id"))
    assigned_to = Column(Integer, ForeignKey("users.id"))  # for internal opportunity management

class EventRegistration(Base):
    __tablename__ = "event_registrations"
    
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False)
    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False)
    registration_date = Column(DateTime, default=func.current_timestamp())
    
    # Relations
    event = relationship("Event", foreign_keys=[event_id])
    
    # Contrainte unique pour éviter les doublons
    __table_args__ = (
        UniqueConstraint('event_id', 'email', name='uq_event_registration'),
    )

class OpportunityApplication(Base):
    __tablename__ = "opportunity_applications"
    
    id = Column(Integer, primary_key=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("opportunities.id"), nullable=False)
    applicant_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Null si candidature anonyme
    startup_id = Column(Integer, ForeignKey("startups.id"), nullable=True)  # Si candidature pour une startup
    
    # Informations du candidat (peut être différent de l'utilisateur connecté)
    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False)
    phone = Column(String(50))
    company = Column(String(255))  # Nom de l'entreprise/startup
    
    # Détails de la candidature
    motivation_letter = Column(Text)
    cv_url = Column(String(500))  # URL vers le CV téléchargé
    portfolio_url = Column(String(500))
    experience = Column(Text)
    pitch_deck_url = Column(String(500))  # Pour les startups
    
    # Statut et métadonnées
    status = Column(String(50), default="pending")  # pending, reviewed, accepted, rejected
    application_date = Column(DateTime, default=func.current_timestamp())
    reviewed_at = Column(DateTime)
    reviewed_by = Column(Integer, ForeignKey("users.id"))
    notes = Column(Text)  # Notes internes pour l'évaluation
    
    # Relations
    opportunity = relationship("Opportunity", foreign_keys=[opportunity_id])
    applicant = relationship("User", foreign_keys=[applicant_id])
    startup = relationship("Startup", foreign_keys=[startup_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])
    
    # Contrainte unique pour éviter les doublons
    __table_args__ = (
        UniqueConstraint('opportunity_id', 'email', name='uq_opportunity_application'),
    )