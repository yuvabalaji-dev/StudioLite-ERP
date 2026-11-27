
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class LeaveTypeCreate(BaseModel):
    leave_type_name: str = Field(min_length=2, max_length=100)
    annual_allowance: Decimal | None = None
    description: str | None = None
    is_paid: bool = True


class LeaveTypeResponse(BaseModel):
    leave_type_id: int
    leave_type_name: str
    annual_allowance: Decimal | None
    description: str | None
    is_paid: bool
    is_active: bool

    model_config = {"from_attributes": True}


class LeaveRequestCreate(BaseModel):
    employee_id: int
    leave_type_id: int
    start_date: date
    end_date: date
    reason: str | None = None


class LeaveRequestResponse(BaseModel):
    leave_request_id: int
    employee_id: int
    leave_type_id: int
    start_date: date
    end_date: date
    total_days: Decimal
    reason: str | None
    request_status: str | None
    applied_at: datetime | None

    model_config = {"from_attributes": True}


class LeaveDecision(BaseModel):
    remarks: str | None = None
