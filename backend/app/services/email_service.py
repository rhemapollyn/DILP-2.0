"""Transactional email over SMTP.

Only the standard library is used. When SMTP details are missing the message is
logged instead of sent, so local development still works without a mailbox.
"""

from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("dilp.email")


def send_email(to: str, subject: str, body: str) -> bool:
    """Send a plain-text email. Returns False when delivery is not configured."""
    if not settings.email_enabled:
        logger.info("Email not configured, skipped: %s", subject)
        return False

    message = EmailMessage()
    message["From"] = settings.email_from or settings.smtp_username
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.starttls()
            # Gmail shows app passwords in groups of four; spaces are not part of it.
            server.login(settings.smtp_username, settings.smtp_password.replace(" ", ""))
            server.send_message(message)
        return True
    except Exception:  # noqa: BLE001 - a failed email must not crash the request
        logger.exception("Could not send email to %s", to)
        return False


def send_password_reset(to: str, reset_link: str) -> bool:
    return send_email(
        to,
        "Reset your DILP password",
        "Someone asked to reset the password for this DILP account.\n\n"
        f"Open this link to choose a new password:\n{reset_link}\n\n"
        "The link works once and expires in 15 minutes.\n"
        "If you did not ask for this, you can ignore this email.",
    )
