
from sqlalchemy import (
    Column, BigInteger, String, Text, Date,
    DateTime, DECIMAL, ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class Task(Base):
    __tablename__ = "tasks"

    task_id = Column(BigInteger, primary_key=True, index=True)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"), nullable=False)
    parent_task_id = Column(BigInteger, ForeignKey("tasks.task_id"))
    task_title = Column(String(200), nullable=False)
    description = Column(Text)
    assigned_to = Column(BigInteger, ForeignKey("employees.employee_id"))
    created_by = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    priority = Column(String(20), default="MEDIUM")
    task_status = Column(String(30), default="TODO")
    start_date = Column(Date)
    due_date = Column(Date)
    estimated_hours = Column(DECIMAL(7, 2))
    completed_at = Column(DateTime)
    created_at = Column(DateTime, server_default=func.current_timestamp())
    updated_at = Column(DateTime, onupdate=func.current_timestamp())


class TaskComment(Base):
    __tablename__ = "task_comments"

    comment_id = Column(BigInteger, primary_key=True, index=True)
    task_id = Column(BigInteger, ForeignKey("tasks.task_id"), nullable=False)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    comment_text = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.current_timestamp())


class TaskStatusHistory(Base):
    __tablename__ = "task_status_history"

    history_id = Column(BigInteger, primary_key=True, index=True)
    task_id = Column(BigInteger, ForeignKey("tasks.task_id"), nullable=False)
    previous_status = Column(String(30))
    new_status = Column(String(30), nullable=False)
    changed_by = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    change_reason = Column(Text)
    changed_at = Column(DateTime, server_default=func.current_timestamp())


class WorkLog(Base):
    __tablename__ = "work_logs"

    work_log_id = Column(BigInteger, primary_key=True, index=True)
    task_id = Column(BigInteger, ForeignKey("tasks.task_id"), nullable=False)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    work_date = Column(Date, nullable=False)
    hours_worked = Column(DECIMAL(6, 2), nullable=False)
    description = Column(Text)


class TaskApproval(Base):
    __tablename__ = "task_approvals"

    task_approval_id = Column(BigInteger, primary_key=True, index=True)
    task_id = Column(BigInteger, ForeignKey("tasks.task_id"), nullable=False)
    approver_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    approval_status = Column(String(30), default="PENDING")
    comments = Column(Text)
    requested_at = Column(DateTime, server_default=func.current_timestamp())
    reviewed_at = Column(DateTime)


class TaskAttachment(Base):
    __tablename__ = "task_attachments"

    attachment_id = Column(BigInteger, primary_key=True, index=True)
    task_id = Column(BigInteger, ForeignKey("tasks.task_id"), nullable=False)
    uploaded_by = Column(BigInteger, ForeignKey("users.user_id"), nullable=False)
    original_file_name = Column(String(255), nullable=False)
    storage_key = Column(String(500), nullable=False)
    mime_type = Column(String(100))
    file_size = Column(BigInteger)
    uploaded_at = Column(DateTime, server_default=func.current_timestamp())
