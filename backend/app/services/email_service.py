import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class EmailService:
    def send_password_reset_otp(
        self,
        recipient_email: str,
        recipient_name: str,
        otp: str,
        expires_in_minutes: int,
    ) -> bool:
        settings = get_settings()
        if not settings.smtp_enabled:
            logger.warning("Password reset email skipped because SMTP is not configured.")
            return False

        message = EmailMessage()
        message["Subject"] = "Your Inventory password reset code"
        message["From"] = (
            f"{settings.smtp_from_name} <{settings.smtp_from_email}>"
            if settings.smtp_from_name
            else settings.smtp_from_email
        )
        message["To"] = recipient_email
        message.set_content(
            "\n".join(
                [
                    f"Hello {recipient_name},",
                    "",
                    f"Your password reset OTP is: {otp}",
                    f"This code expires in {expires_in_minutes} minutes.",
                    "",
                    "If you did not request this, you can ignore this email.",
                ]
            )
        )

        try:
            if settings.smtp_use_ssl:
                context = ssl.create_default_context()
                with smtplib.SMTP_SSL(
                    settings.smtp_host,
                    settings.smtp_port,
                    timeout=settings.smtp_timeout_seconds,
                    context=context,
                ) as server:
                    self._login(server)
                    server.send_message(message)
            else:
                with smtplib.SMTP(
                    settings.smtp_host,
                    settings.smtp_port,
                    timeout=settings.smtp_timeout_seconds,
                ) as server:
                    if settings.smtp_use_tls:
                        server.starttls(context=ssl.create_default_context())
                    self._login(server)
                    server.send_message(message)
        except smtplib.SMTPException:
            logger.exception("Password reset email delivery failed.")
            return False
        except OSError:
            logger.exception("Password reset email connection failed.")
            return False

        return True

    def _login(self, server: smtplib.SMTP) -> None:
        settings = get_settings()
        if settings.smtp_username and settings.smtp_password:
            server.login(settings.smtp_username, settings.smtp_password)
