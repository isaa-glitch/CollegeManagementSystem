import os
import requests
from flask import current_app
from backend.config import Config

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"

def send_email(to_email: str, subject: str, html_content: str, sender_name: str = None, sender_email: str = None) -> dict:
    """Send a transactional email via Brevo (Sendinblue).
    Returns the JSON response from Brevo or raises an exception on failure.
    """
    api_key = os.getenv("BREVO_API_KEY")
    if not api_key:
        raise RuntimeError("BREVO_API_KEY not set in environment")
    sender_name = sender_name or os.getenv("BREVO_SENDER_NAME", "College Management System")
    sender_email = sender_email or os.getenv("BREVO_SENDER_EMAIL", "no-reply@example.com")

    payload = {
        "sender": {"name": sender_name, "email": sender_email},
        "to": [{"email": to_email}],
        "subject": subject,
        "htmlContent": html_content,
    }
    headers = {
        "api-key": api_key,
        "Content-Type": "application/json",
    }
    response = requests.post(BREVO_API_URL, json=payload, headers=headers, timeout=10)
    response.raise_for_status()
    return response.json()
