
from decimal import Decimal
from pydantic import BaseModel


class EmployeeReport(BaseModel):
    total_employees: int
    active_employees: int
    inactive_employees: int


class ProjectReport(BaseModel):
    total_projects: int
    completed_projects: int
    in_progress_projects: int
    planned_projects: int


class AttendanceReport(BaseModel):
    total_records: int
    present_count: int
    absent_count: int
    average_working_hours: Decimal | None


class TaskReport(BaseModel):
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    in_progress_tasks: int


class FinancialReport(BaseModel):
    total_invoice_amount: Decimal
    total_payments_received: Decimal
    total_expenses: Decimal
