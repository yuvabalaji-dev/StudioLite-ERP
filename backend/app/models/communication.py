
from sqlalchemy import (
    Column, BigInteger, String, Text,
    DateTime, Boolean, ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class Announcement(Base):
    __tablename__ = "announcements"

    announcement_id = Column(BigInteger, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    created_by = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    publish_at = Column(DateTime)
    expires_at = Column(DateTime)
    status = Column(String(30), default="DRAFT")
    created_at = Column(DateTime, server_default=func.current_timestamp())


class AnnouncementRecipient(Base):
    __tablename__ = "announcement_recipients"

    recipient_id = Column(BigInteger, primary_key=True, index=True)
    announcement_id = Column(
        BigInteger,
        ForeignKey("announcements.announcement_id"),
        nullable=False
    )
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime)


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    title = Column(String(200), nullable=False)
    message = Column(Text)
    notification_type = Column(String(50))
    related_module = Column(String(100))
    related_record_id = Column(BigInteger)
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.current_timestamp())


class EmailLog(Base):
    __tablename__ = "email_logs"

    email_log_id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"))
    recipient_email = Column(String(150), nullable=False)
    subject = Column(String(200))
    email_type = Column(String(100))
    delivery_status = Column(String(30), default="PENDING")
    error_message = Column(Text)
    sent_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.current_timestamp())


class CompanySetting(Base):
    __tablename__ = "company_settings"

    setting_id = Column(BigInteger, primary_key=True, index=True)
    setting_key = Column(String(150), nullable=False, unique=True)
    setting_value = Column(Text)
    setting_group = Column(String(100))
    updated_by = Column(BigInteger, ForeignKey("users.user_id"))
    updated_at = Column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp()
    )
