
from datetime import date, time
from decimal import Decimal

from pydantic import BaseModel, Field


class AttendanceCheckIn(BaseModel):
    employee_id: int
    attendance_date: date
    check_in: time
    remarks: str | None = None


class AttendanceCheckOut(BaseModel):
    check_out: time


class AttendanceResponse(BaseModel):
    attendance_id: int
    employee_id: int
    attendance_date: date
    check_in: time | None
    check_out: time | None
    total_working_hours: Decimal | None
    attendance_status: str | None
    remarks: str | None

    model_config = {"from_attributes": True}
