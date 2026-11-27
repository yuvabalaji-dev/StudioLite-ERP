
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class ProjectCreate(BaseModel):
    project_code: str = Field(min_length=2, max_length=50)
    project_name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    client_id: int | None = None
    project_manager_id: int | None = None
    start_date: date | None = None
    end_date: date | None = None
    project_status: str = "PLANNED"
    priority: str = "MEDIUM"


class ProjectResponse(BaseModel):
    project_id: int
    project_code: str
    project_name: str
    description: str | None
    client_id: int | None
    project_manager_id: int | None
    start_date: date | None
    end_date: date | None
    project_status: str | None
    priority: str | None
    progress_percentage: Decimal | None
    created_at: datetime | None

    model_config = {"from_attributes": True}


class ProjectMemberCreate(BaseModel):
    employee_id: int
    project_role: str | None = None


class ProjectMemberResponse(BaseModel):
    project_member_id: int
    project_id: int
    employee_id: int
    project_role: str | None
    member_status: str | None

    model_config = {"from_attributes": True}


class MilestoneCreate(BaseModel):
    milestone_name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    due_date: date | None = None


class MilestoneResponse(BaseModel):
    milestone_id: int
    project_id: int
    milestone_name: str
    description: str | None
    due_date: date | None
    completion_date: date | None
    milestone_status: str | None

    model_config = {"from_attributes": True}


class ResourceAllocationCreate(BaseModel):
    employee_id: int
    allocation_percentage: Decimal = Field(gt=0, le=100)
    start_date: date | None = None
    end_date: date | None = None


class ResourceAllocationResponse(BaseModel):
    allocation_id: int
    project_id: int
    employee_id: int
    allocation_percentage: Decimal
    start_date: date | None
    end_date: date | None
    allocation_status: str | None

    model_config = {"from_attributes": True}
