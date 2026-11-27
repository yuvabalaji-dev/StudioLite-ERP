
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


# -------------------------
# Task Schemas
# -------------------------

class TaskCreate(BaseModel):
    project_id: int
    parent_task_id: int | None = None
    task_title: str = Field(min_length=2, max_length=200)
    description: str | None = None
    assigned_to: int | None = None
    created_by: int
    priority: str = "MEDIUM"
    start_date: date | None = None
    due_date: date | None = None
    estimated_hours: Decimal | None = Field(default=None, gt=0)


class TaskUpdate(BaseModel):
    task_title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    assigned_to: int | None = None
    priority: str | None = None
    start_date: date | None = None
    due_date: date | None = None
    estimated_hours: Decimal | None = Field(default=None, gt=0)


class TaskStatusUpdate(BaseModel):
    task_status: str
    changed_by: int
    change_reason: str | None = None


class TaskResponse(BaseModel):
    task_id: int
    project_id: int
    parent_task_id: int | None
    task_title: str
    description: str | None
    assigned_to: int | None
    created_by: int
    priority: str | None
    task_status: str | None
    start_date: date | None
    due_date: date | None
    estimated_hours: Decimal | None
    completed_at: datetime | None
    created_at: datetime | None
    updated_at: datetime | None

    model_config = {"from_attributes": True}


# -------------------------
# Task Comment Schemas
# -------------------------

class TaskCommentCreate(BaseModel):
    user_id: int
    comment_text: str = Field(min_length=1)


class TaskCommentResponse(BaseModel):
    comment_id: int
    task_id: int
    user_id: int
    comment_text: str
    created_at: datetime | None

    model_config = {"from_attributes": True}


# -------------------------
# Work Log Schemas
# -------------------------

class WorkLogCreate(BaseModel):
    employee_id: int
    work_date: date
    hours_worked: Decimal = Field(gt=0, le=24)
    description: str | None = None


class WorkLogResponse(BaseModel):
    work_log_id: int
    task_id: int
    employee_id: int
    work_date: date
    hours_worked: Decimal
    description: str | None

    model_config = {"from_attributes": True}


# -------------------------
# Task Approval Schemas
# -------------------------

class TaskApprovalCreate(BaseModel):
    approver_id: int


class TaskApprovalDecision(BaseModel):
    approval_status: str
    comments: str | None = None


class TaskApprovalResponse(BaseModel):
    task_approval_id: int
    task_id: int
    approver_id: int
    approval_status: str | None
    comments: str | None
    requested_at: datetime | None
    reviewed_at: datetime | None

    model_config = {"from_attributes": True}
