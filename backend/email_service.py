import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
import secrets
import string
from typing import Optional
from sqlalchemy.orm import Session
from models import User

# Configuration SMTP Gmail
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_USER = "vibecallin@gmail.com"
SMTP_PASSWORD = "hdis grps otdp bozv"

def generate_reset_token() -> str:
    """Génère un token de réinitialisation sécurisé"""
    return ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(32))

def create_reset_token(user: User, db: Session) -> str:
    """Crée et sauvegarde un token de réinitialisation pour l'utilisateur"""
    token = generate_reset_token()
    expires = datetime.utcnow() + timedelta(hours=1)  # Token valide 1 heure
    
    setattr(user, 'reset_token', token)
    setattr(user, 'reset_token_expires', expires)
    db.commit()
    
    return token

def verify_reset_token(token: str, db: Session) -> Optional[User]:
    """Vérifie si un token de réinitialisation est valide"""
    user = db.query(User).filter(
        User.reset_token == token,
        User.reset_token_expires > datetime.utcnow()
    ).first()
    
    return user

def clear_reset_token(user: User, db: Session):
    """Supprime le token de réinitialisation de l'utilisateur"""
    setattr(user, 'reset_token', None)
    setattr(user, 'reset_token_expires', None)
    db.commit()

def send_reset_email(email: str, token: str, user_name: str) -> bool:
    """Envoie un email de réinitialisation de mot de passe"""
    try:
        # Créer le message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = "Password Reset Request - JEB Incubator"
        msg['From'] = SMTP_USER
        msg['To'] = email
        
        # URL de réinitialisation (à adapter selon votre frontend)
        reset_url = f"http://localhost:4000/reset-password/confirm?token={token}"
        
        # Contenu HTML de l'email
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Password Reset - JEB Incubator</title>
            <style>
                body {{
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                }}
                .header {{
                    background-color: #f8f9fa;
                    padding: 20px;
                    text-align: center;
                    border-radius: 8px 8px 0 0;
                }}
                .content {{
                    background-color: #ffffff;
                    padding: 30px;
                    border: 1px solid #e9ecef;
                    border-top: none;
                }}
                .button {{
                    display: inline-block;
                    background-color: #007bff;
                    color: white;
                    padding: 12px 24px;
                    text-decoration: none;
                    border-radius: 5px;
                    margin: 20px 0;
                }}
                .footer {{
                    background-color: #f8f9fa;
                    padding: 20px;
                    text-align: center;
                    border-radius: 0 0 8px 8px;
                    font-size: 12px;
                    color: #6c757d;
                }}
            </style>
        </head>
        <body>
            <div class="header">
                <h1>JEB Incubator</h1>
            </div>
            <div class="content">
                <h2>Password Reset Request</h2>
                <p>Hello {user_name},</p>
                <p>We received a request to reset your password for your JEB Incubator account.</p>
                <p>Click the button below to reset your password:</p>
                <p style="text-align: center;">
                    <a href="{reset_url}" class="button">Reset Password</a>
                </p>
                <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 4px;">
                    {reset_url}
                </p>
                <p><strong>This link will expire in 1 hour for security reasons.</strong></p>
                <p>If you didn't request this password reset, please ignore this email. Your password will remain unchanged.</p>
                <p>Best regards,<br>The JEB Incubator Team</p>
            </div>
            <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
                <p>© 2024 JEB Incubator. All rights reserved.</p>
            </div>
        </body>
        </html>
        """
        
        # Contenu texte de l'email
        text_content = f"""
        Password Reset Request - JEB Incubator
        
        Hello {user_name},
        
        We received a request to reset your password for your JEB Incubator account.
        
        To reset your password, please visit the following link:
        {reset_url}
        
        This link will expire in 1 hour for security reasons.
        
        If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
        
        Best regards,
        The JEB Incubator Team
        
        ---
        This is an automated message. Please do not reply to this email.
        © 2024 JEB Incubator. All rights reserved.
        """
        
        # Attacher les contenus
        text_part = MIMEText(text_content, 'plain', 'utf-8')
        html_part = MIMEText(html_content, 'html', 'utf-8')
        
        msg.attach(text_part)
        msg.attach(html_part)
        
        # Créer une connexion sécurisée
        context = ssl.create_default_context()
        
        # Envoyer l'email
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.starttls(context=context)
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)
        
        return True
        
    except Exception as e:
        print(f"Error sending email: {e}")
        return False
