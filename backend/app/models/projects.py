
from sqlalchemy import (
    Column, BigInteger, String, Text, Date,
    DateTime, DECIMAL, ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class Project(Base):
    __tablename__ = "projects"

    project_id = Column(BigInteger, primary_key=True, index=True)
    project_code = Column(String(50), nullable=False, unique=True)
    project_name = Column(String(150), nullable=False)
    description = Column(Text)
    client_id = Column(BigInteger, ForeignKey("clients.client_id"))
    project_manager_id = Column(BigInteger, ForeignKey("employees.employee_id"))
    start_date = Column(Date)
    end_date = Column(Date)
    project_status = Column(String(30), default="PLANNED")
    priority = Column(String(20), default="MEDIUM")
    progress_percentage = Column(DECIMAL(5, 2), default=0)
    created_at = Column(DateTime, server_default=func.current_timestamp())
    updated_at = Column(DateTime, onupdate=func.current_timestamp())


class ProjectMember(Base):
    __tablename__ = "project_members"

    project_member_id = Column(BigInteger, primary_key=True, index=True)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"), nullable=False)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    project_role = Column(String(100))
    joined_at = Column(DateTime, server_default=func.current_timestamp())
    member_status = Column(String(30), default="ACTIVE")


class ProjectMilestone(Base):
    __tablename__ = "project_milestones"

    milestone_id = Column(BigInteger, primary_key=True, index=True)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"), nullable=False)
    milestone_name = Column(String(150), nullable=False)
    description = Column(Text)
    due_date = Column(Date)
    completion_date = Column(Date)
    milestone_status = Column(String(30), default="PENDING")


class ResourceAllocation(Base):
    __tablename__ = "resource_allocations"

    allocation_id = Column(BigInteger, primary_key=True, index=True)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"), nullable=False)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    allocation_percentage = Column(DECIMAL(5, 2), nullable=False)
    start_date = Column(Date)
    end_date = Column(Date)
    allocation_status = Column(String(30), default="ACTIVE")
