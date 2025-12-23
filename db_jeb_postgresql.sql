-- Base de données JEB Incubator - PostgreSQL version
-- Création des tables pour le projet

-- Table des utilisateurs (avec système d'authentification)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- Pour l'authentification locale
    role VARCHAR(50) NOT NULL DEFAULT 'visitor' CHECK (role IN ('admin', 'startup', 'investor', 'partner', 'visitor', 'founder')),
    founder_id INTEGER NULL, -- Référence vers founders si c'est un fondateur
    investor_id INTEGER NULL, -- Référence vers investors si c'est un investisseur
    partner_id INTEGER NULL, -- Référence vers partners si c'est un partenaire
    profile_image TEXT NULL, -- Base64 de l'image
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    -- Champs pour la réinitialisation de mot de passe
    reset_token VARCHAR(255) NULL,
    reset_token_expires TIMESTAMP NULL
);

-- Table des startups
CREATE TABLE IF NOT EXISTS startups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    legal_status VARCHAR(100) NULL,
    address TEXT NULL,
    email VARCHAR(255) UNIQUE NOT NULL, -- UNIQUE constraint for ON CONFLICT
    phone VARCHAR(50) NULL,
    description TEXT NULL,
    website_url VARCHAR(500) NULL,
    social_media_url VARCHAR(500) NULL,
    project_status VARCHAR(100) NULL,
    needs TEXT NULL,
    sector VARCHAR(100) NULL,
    maturity VARCHAR(100) NULL,
    is_featured BOOLEAN DEFAULT FALSE, -- Pour les projets mis en avant
    logo TEXT NULL, -- Base64 de l'image/logo
    view_count INTEGER DEFAULT 0, -- Compteur de clics sur le site web
    website_view_count INTEGER DEFAULT 0, -- Compteur de vues du site web dans l'application
    social_view_count INTEGER DEFAULT 0, -- Compteur de clics sur les réseaux sociaux
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des fondateurs
CREATE TABLE IF NOT EXISTS founders (
    id SERIAL PRIMARY KEY,
    startup_id INTEGER NULL, -- Made optional to allow independent founder profiles
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(50) NULL,
    role VARCHAR(100) NULL,
    bio TEXT NULL,
    linkedin_url VARCHAR(500) NULL,
    profile_image TEXT NULL, -- Base64 de l'image
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);

-- Table des investisseurs
CREATE TABLE IF NOT EXISTS investors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    legal_status VARCHAR(100) NULL,
    address TEXT NULL,
    email VARCHAR(255) UNIQUE NOT NULL, -- UNIQUE constraint for ON CONFLICT
    phone VARCHAR(50) NULL,
    description TEXT NULL,
    investor_type VARCHAR(100) NULL,
    investment_focus TEXT NULL,
    logo TEXT NULL, -- Base64 de l'image/logo
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des partenaires
CREATE TABLE IF NOT EXISTS partners (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    legal_status VARCHAR(100) NULL,
    address TEXT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NULL,
    description TEXT NULL,
    partnership_type VARCHAR(100) NULL,
    logo TEXT NULL, -- Base64 de l'image/logo
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des actualités/news
CREATE TABLE IF NOT EXISTS news (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    description TEXT NULL,
    news_date DATE NULL,
    location VARCHAR(255) NULL,
    category VARCHAR(100) NULL,
    startup_id INTEGER NULL,
    author_id INTEGER NULL, -- Référence vers users
    image TEXT NULL, -- Base64 de l'image
    is_published BOOLEAN DEFAULT TRUE,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE SET NULL,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE (title, news_date) -- UNIQUE constraint for ON CONFLICT
);

-- Table des événements
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    event_date TIMESTAMP NULL, -- Date de l'événement
    location VARCHAR(255) NULL,
    event_type VARCHAR(100) NULL,
    target_audience VARCHAR(255) NULL,
    max_participants INTEGER NULL,
    current_participants INTEGER DEFAULT 0,
    registration_required BOOLEAN DEFAULT FALSE,
    registration_url VARCHAR(500) NULL,
    image TEXT NULL, -- Base64 de l'image
    is_published BOOLEAN DEFAULT TRUE,
    view_count INTEGER DEFAULT 0, -- Compteur de vues
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (name, event_date) -- UNIQUE constraint for ON CONFLICT
);

-- Table de liaison pour les participants aux événements
CREATE TABLE IF NOT EXISTS event_participants (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'registered' CHECK (status IN ('registered', 'confirmed', 'attended', 'cancelled')),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (event_id, user_id)
);

-- Table des messages internes (communication startups/investisseurs)
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    subject VARCHAR(255) NULL,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    parent_message_id INTEGER NULL, -- Pour les réponses
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_message_id) REFERENCES messages(id) ON DELETE CASCADE
);

-- Table des conversations de chat (Startup ↔ Investor)
CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    startup_id INTEGER NOT NULL,
    investor_id INTEGER NOT NULL,
    subject VARCHAR(255) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
    FOREIGN KEY (investor_id) REFERENCES investors(id) ON DELETE CASCADE,
    UNIQUE (startup_id, investor_id)
);

-- Table des messages de chat
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    conversation_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'link')),
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Table des opportunités de financement/appels à projets
CREATE TABLE IF NOT EXISTS opportunities (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NULL,
    opportunity_type VARCHAR(50) NOT NULL CHECK (opportunity_type IN ('job', 'funding')),
    category VARCHAR(100) NULL,
    startup_id INTEGER NULL REFERENCES startups(id) ON DELETE SET NULL,
    amount VARCHAR(100) NULL,
    deadline TIMESTAMP NULL,
    contact_name VARCHAR(255) NULL,
    contact_email VARCHAR(255) NULL,
    contact_phone VARCHAR(50) NULL,
    organization VARCHAR(255) NULL,
    location VARCHAR(255) NULL,
    requirements TEXT NULL,
    website_url VARCHAR(500) NULL,
    application_url VARCHAR(500) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER NULL, -- Référence vers users
    assigned_to INTEGER NULL, -- Référence vers users
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE (title, deadline) -- UNIQUE constraint for ON CONFLICT
);

-- Table des candidatures aux opportunités
CREATE TABLE IF NOT EXISTS opportunity_applications (
    id SERIAL PRIMARY KEY,
    opportunity_id INTEGER NOT NULL,
    applicant_id INTEGER NULL, -- Référence vers users
    startup_id INTEGER NULL, -- Référence vers startups
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NULL,
    company VARCHAR(255) NULL,
    motivation_letter TEXT NULL,
    cv_url VARCHAR(500) NULL,
    portfolio_url VARCHAR(500) NULL,
    experience TEXT NULL,
    pitch_deck_url VARCHAR(500) NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'accepted', 'rejected')),
    application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP NULL,
    reviewed_by INTEGER NULL, -- Référence vers users
    notes TEXT NULL,
    FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
    FOREIGN KEY (applicant_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE SET NULL,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Table pour les statistiques et analytics
CREATE TABLE IF NOT EXISTS analytics (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('startup', 'news', 'event', 'user')),
    entity_id INTEGER NOT NULL,
    metric_type VARCHAR(20) NOT NULL CHECK (metric_type IN ('view', 'click', 'download', 'contact')),
    user_id INTEGER NULL,
    ip_address INET NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Table des favoris/bookmarks
CREATE TABLE IF NOT EXISTS favorites (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('startup', 'news', 'event', 'investor', 'partner')),
    entity_id INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (user_id, entity_type, entity_id)
);

-- Table des tags/étiquettes
CREATE TABLE IF NOT EXISTS tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table de liaison entre les startups et les tags
CREATE TABLE IF NOT EXISTS startup_tags (
    startup_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    PRIMARY KEY (startup_id, tag_id),
    FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- Table des notifications
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NULL,
    type VARCHAR(10) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    is_read BOOLEAN DEFAULT FALSE,
    action_url VARCHAR(500) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_startups_sector ON startups(sector);
CREATE INDEX IF NOT EXISTS idx_startups_maturity ON startups(maturity);
CREATE INDEX IF NOT EXISTS idx_startups_created_at ON startups(created_at);
CREATE INDEX IF NOT EXISTS idx_news_date ON news(news_date);
CREATE INDEX IF NOT EXISTS idx_news_category ON news(category);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_conversations_startup ON conversations(startup_id);
CREATE INDEX IF NOT EXISTS idx_conversations_investor ON conversations(investor_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_entity ON analytics(entity_type, entity_id);

-- Table des inscriptions aux événements
CREATE TABLE IF NOT EXISTS event_registrations (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_event_registration UNIQUE (event_id, email)
);

-- Index pour les inscriptions aux événements
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_registrations_email ON event_registrations(email);

-- Create triggers to automatically update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply the trigger to tables with updated_at column
CREATE OR REPLACE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_startups_updated_at 
    BEFORE UPDATE ON startups 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_founders_updated_at 
    BEFORE UPDATE ON founders 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_investors_updated_at 
    BEFORE UPDATE ON investors 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_partners_updated_at 
    BEFORE UPDATE ON partners 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_news_updated_at 
    BEFORE UPDATE ON news 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_events_updated_at 
    BEFORE UPDATE ON events 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_opportunities_updated_at 
    BEFORE UPDATE ON opportunities 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_conversations_updated_at 
    BEFORE UPDATE ON conversations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Note: All unique constraints are now defined directly in the CREATE TABLE statements above
-- This ensures they work on any PC without needing manual ALTER commands

-- ========================================
-- MIGRATIONS POUR LES BASES DE DONNÉES EXISTANTES
-- ========================================

-- Migration pour ajouter les colonnes de réinitialisation de mot de passe
-- (Pour les bases de données existantes qui n'ont pas encore ces colonnes)
DO $$ 
BEGIN
    -- Ajouter reset_token si elle n'existe pas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'users' AND column_name = 'reset_token') THEN
        ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) NULL;
    END IF;
    
    -- Ajouter reset_token_expires si elle n'existe pas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'users' AND column_name = 'reset_token_expires') THEN
        ALTER TABLE users ADD COLUMN reset_token_expires TIMESTAMP NULL;
    END IF;
END $$;

DO $$ 
BEGIN
    -- Assurer que startup_id peut être NULL (pour permettre des profils fondateurs indépendants)
    ALTER TABLE founders ALTER COLUMN startup_id DROP NOT NULL;
    
    -- Ajouter une contrainte unique sur (startup_id, email) pour ON CONFLICT
    -- mais seulement si les deux champs ne sont pas NULL
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'founders_startup_email_unique' 
                   AND table_name = 'founders') THEN
        ALTER TABLE founders ADD CONSTRAINT founders_startup_email_unique 
        UNIQUE (startup_id, email);
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        NULL;
END $$;

CREATE TABLE IF NOT EXISTS startup_investors (
    id SERIAL PRIMARY KEY,
    startup_id INTEGER NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
    investor_id INTEGER NOT NULL REFERENCES investors(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(startup_id, investor_id)
);

-- Insertion de quelques opportunités de test
INSERT INTO opportunities (title, description, opportunity_type, organization, location, amount, deadline, requirements, contact_name, contact_email, contact_phone, website_url, is_active, is_featured, created_at) VALUES 
(
    'Senior Full Stack Developer', 
    'Join our innovative fintech startup and help build the future of digital payments. We are looking for an experienced full stack developer with expertise in React, Node.js, and cloud technologies.',
    'job',
    'FinTech Solutions Ltd',
    'Lyon, France',
    '65000',
    '2025-12-31 23:59:59',
    'Bachelor''s degree in Computer Science or related field, 5+ years of experience in full stack development, experience with React, Node.js, PostgreSQL, AWS/Azure, and agile methodologies.',
    'Sarah Johnson',
    'sarah.johnson@fintech-solutions.com',
    '+33 4 78 90 12 34',
    'https://www.fintech-solutions.com/careers',
    true,
    true,
    CURRENT_TIMESTAMP
),
(
    'Seed Funding Round - €500K', 
    'We are seeking strategic investors for our Series A funding round. Our AI-powered logistics platform has shown 300% growth in the past year and is ready to scale across Europe.',
    'funding',
    'LogiSmart AI',
    'Paris, France',
    '500000',
    '2025-10-15 23:59:59',
    'Investment focus on B2B SaaS, logistics/supply chain experience preferred, minimum investment €25K, strategic partnership opportunities available.',
    'Michael Chen',
    'michael.chen@logismart-ai.com',
    '+33 1 42 87 65 43',
    'https://www.logismart-ai.com/investors',
    true,
    false,
    CURRENT_TIMESTAMP
) ON CONFLICT (title, deadline) DO NOTHING;
