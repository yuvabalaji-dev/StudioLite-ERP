
from sqlalchemy import Column, BigInteger, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.database.connection import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(BigInteger, primary_key=True, index=True)
    username = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)
    account_status = Column(String(20), default="ACTIVE")
    last_login = Column(DateTime)
    created_at = Column(DateTime, server_default=func.current_timestamp())
    updated_at = Column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp()
    )


class UserRole(Base):
    __tablename__ = "user_roles"

    user_role_id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    role_id = Column(BigInteger, ForeignKey("roles.role_id"), nullable=False)


class RolePermission(Base):
    __tablename__ = "role_permissions"

    role_permission_id = Column(BigInteger, primary_key=True, index=True)
    role_id = Column(BigInteger, ForeignKey("roles.role_id"), nullable=False)
    permission_id = Column(
        BigInteger,
        ForeignKey("permissions.permission_id"),
        nullable=False
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"))
    action = Column(String(100), nullable=False)
    module_name = Column(String(100))
    record_id = Column(BigInteger)
    description = Column(Text)
    ip_address = Column(String(45))
    created_at = Column(DateTime, server_default=func.current_timestamp())
