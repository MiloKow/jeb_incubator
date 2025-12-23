from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, date

class UserBase(BaseModel):
    email: str
    name: str
    role: str = "visitor"
    founder_id: Optional[int] = None
    investor_id: Optional[int] = None
    partner_id: Optional[int] = None
    profile_image: Optional[str] = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserCreateFromAPI(UserBase):
    password: str
    is_from_api: bool = True

class UserUpdate(BaseModel):
    email: Optional[str] = None
    name: Optional[str] = None
    role: Optional[str] = None
    founder_id: Optional[int] = None
    investor_id: Optional[int] = None
    partner_id: Optional[int] = None
    profile_image: Optional[str] = None
    is_active: Optional[bool] = None

class User(UserBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    last_login: Optional[datetime] = None

    class Config:
        from_attributes = True

# Schémas pour l'authentification
class UserLogin(BaseModel):
    email: str
    password: str

class UserRegister(UserBase):
    password: str

class PasswordReset(BaseModel):
    email: str
    new_password: str

class PasswordResetRequest(BaseModel):
    email: str

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class StartupBase(BaseModel):
    name: str
    legal_status: Optional[str] = None
    address: Optional[str] = None
    email: str
    phone: Optional[str] = None
    description: Optional[str] = None
    website_url: Optional[str] = None
    social_media_url: Optional[str] = None
    project_status: Optional[str] = None
    needs: Optional[str] = None
    sector: Optional[str] = None
    maturity: Optional[str] = None
    is_featured: bool = False
    logo: Optional[str] = None
    view_count: int = 0
    website_view_count: int = 0

class StartupCreate(StartupBase):
    pass

class StartupUpdate(BaseModel):
    name: Optional[str] = None
    legal_status: Optional[str] = None
    address: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    description: Optional[str] = None
    website_url: Optional[str] = None
    social_media_url: Optional[str] = None
    project_status: Optional[str] = None
    needs: Optional[str] = None
    sector: Optional[str] = None
    maturity: Optional[str] = None
    is_featured: Optional[bool] = None
    logo: Optional[str] = None
    view_count: Optional[int] = None
    website_view_count: Optional[int] = None

class Startup(StartupBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class InvestorBase(BaseModel):
    name: str
    legal_status: Optional[str] = None
    address: Optional[str] = None
    email: str
    phone: Optional[str] = None
    description: Optional[str] = None
    investor_type: Optional[str] = None
    investment_focus: Optional[str] = None
    logo: Optional[str] = None

class InvestorCreate(InvestorBase):
    pass

class InvestorUpdate(BaseModel):
    name: Optional[str] = None
    legal_status: Optional[str] = None
    address: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    description: Optional[str] = None
    investor_type: Optional[str] = None
    investment_focus: Optional[str] = None
    logo: Optional[str] = None

class Investor(InvestorBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class NewsBase(BaseModel):
    title: str
    description: Optional[str] = None
    news_date: Optional[date] = None
    location: Optional[str] = None
    category: Optional[str] = None
    startup_id: Optional[int] = None
    author_id: Optional[int] = None
    image: Optional[str] = None
    is_published: bool = True
    view_count: int = 0

class NewsCreate(NewsBase):
    pass

class NewsUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    news_date: Optional[date] = None
    location: Optional[str] = None
    category: Optional[str] = None
    startup_id: Optional[int] = None
    author_id: Optional[int] = None
    image: Optional[str] = None
    is_published: Optional[bool] = None
    view_count: Optional[int] = None

class News(NewsBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class EventBase(BaseModel):
    name: str
    description: Optional[str] = None
    event_date: Optional[datetime] = None
    location: Optional[str] = None
    event_type: Optional[str] = None
    target_audience: Optional[str] = None
    max_participants: Optional[int] = None
    current_participants: int = 0
    registration_required: bool = False
    registration_url: Optional[str] = None
    image: Optional[str] = None
    is_published: bool = True
    view_count: int = 0

class EventCreate(EventBase):
    pass

class EventUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    event_date: Optional[datetime] = None
    location: Optional[str] = None
    event_type: Optional[str] = None
    target_audience: Optional[str] = None
    max_participants: Optional[int] = None
    current_participants: Optional[int] = None
    registration_required: Optional[bool] = None
    registration_url: Optional[str] = None
    image: Optional[str] = None
    is_published: Optional[bool] = None
    view_count: Optional[int] = None

class Event(EventBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class FounderBase(BaseModel):
    startup_id: Optional[int] = None  # Made optional to allow independent founder profiles
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[str] = None
    bio: Optional[str] = None
    linkedin_url: Optional[str] = None
    profile_image: Optional[str] = None

class FounderCreate(FounderBase):
    pass

class FounderUpdate(BaseModel):
    startup_id: Optional[int] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[str] = None
    bio: Optional[str] = None
    linkedin_url: Optional[str] = None
    profile_image: Optional[str] = None

class Founder(FounderBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Schémas pour le système de chat
class ConversationBase(BaseModel):
    startup_id: int
    investor_id: int
    subject: Optional[str] = None
    is_active: bool = True

class ConversationCreate(ConversationBase):
    pass

class ConversationUpdate(BaseModel):
    subject: Optional[str] = None
    is_active: Optional[bool] = None

class Conversation(ConversationBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    startup_name: Optional[str] = None
    investor_name: Optional[str] = None
    last_message: Optional[str] = None
    last_message_at: Optional[datetime] = None
    unread_count: Optional[int] = 0

    class Config:
        from_attributes = True

class ChatMessageBase(BaseModel):
    conversation_id: int
    content: str
    message_type: str = "text"

class ChatMessageCreate(ChatMessageBase):
    pass

class ChatMessageSend(BaseModel):
    content: str
    message_type: str = "text"

class ChatMessageUpdate(BaseModel):
    content: Optional[str] = None
    is_read: Optional[bool] = None

class ChatMessage(ChatMessageBase):
    id: int
    sender_id: int
    is_read: bool = False
    read_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    sender_name: Optional[str] = None
    sender_role: Optional[str] = None

    class Config:
        from_attributes = True

class ConversationWithMessages(Conversation):
    messages: List[ChatMessage] = []

# Schémas pour les opportunités
class OpportunityBase(BaseModel):
    title: str
    description: Optional[str] = None
    opportunity_type: str  # job, funding
    startup_id: Optional[int] = None
    amount: Optional[str] = None
    deadline: Optional[datetime] = None
    contact_name: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    organization: Optional[str] = None
    location: Optional[str] = None
    requirements: Optional[str] = None
    website_url: Optional[str] = None
    application_url: Optional[str] = None
    is_active: bool = True
    is_featured: bool = False
    view_count: int = 0
    created_by: Optional[int] = None
    assigned_to: Optional[int] = None

class OpportunityCreate(OpportunityBase):
    pass

class OpportunityUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    opportunity_type: Optional[str] = None
    amount: Optional[str] = None
    deadline: Optional[datetime] = None
    contact_name: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    organization: Optional[str] = None
    location: Optional[str] = None
    requirements: Optional[str] = None
    website_url: Optional[str] = None
    application_url: Optional[str] = None
    is_active: Optional[bool] = None
    is_featured: Optional[bool] = None
    view_count: Optional[int] = None
    assigned_to: Optional[int] = None

class Opportunity(OpportunityBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Schémas pour les candidatures aux opportunités
class OpportunityApplicationBase(BaseModel):
    opportunity_id: int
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
    startup_id: Optional[int] = None

class OpportunityApplicationCreate(OpportunityApplicationBase):
    pass

class OpportunityApplicationAnonymousCreate(BaseModel):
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

class OpportunityApplicationUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None

class OpportunityApplication(OpportunityApplicationBase):
    id: int
    applicant_id: Optional[int] = None
    status: str = "pending"
    application_date: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[int] = None
    notes: Optional[str] = None
    
    class Config:
        from_attributes = True

# Schéma pour l'investissement
class InvestmentData(BaseModel):
    investor_type: str
    investment_focus: str

# Schémas pour l'inscription aux événements
class EventRegistrationBase(BaseModel):
    event_id: int
    first_name: str
    last_name: str
    email: str
    phone: str

class EventRegistrationCreate(EventRegistrationBase):
    pass

class EventRegistration(EventRegistrationBase):
    id: int
    registration_date: Optional[datetime] = None

    class Config:
        from_attributes = True