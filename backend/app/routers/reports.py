
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.core.rbac import require_roles

from app.models.employee import Employee, Attendance
from app.models.projects import Project
from app.models.tasks import Task
from app.models.finance import Invoice, Payment, Expense

from app.schemas.report import (
    EmployeeReport,
    ProjectReport,
    AttendanceReport,
    TaskReport,
    FinancialReport
)

router = APIRouter(
    prefix="/api/reports",
    tags=["Reports & Analytics"]
)


# EMPLOYEE REPORT

@router.get("/employees", response_model=EmployeeReport)
def employee_report(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR"))
):
    total = db.query(func.count(Employee.employee_id)).scalar() or 0

    active = db.query(func.count(Employee.employee_id)).filter(
        Employee.employment_status == "ACTIVE"
    ).scalar() or 0

    return {
        "total_employees": total,
        "active_employees": active,
        "inactive_employees": total - active
    }


# PROJECT REPORT

@router.get("/projects", response_model=ProjectReport)
def project_report(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    total = db.query(func.count(Project.project_id)).scalar() or 0

    completed = db.query(func.count(Project.project_id)).filter(
        Project.project_status == "COMPLETED"
    ).scalar() or 0

    in_progress = db.query(func.count(Project.project_id)).filter(
        Project.project_status == "IN_PROGRESS"
    ).scalar() or 0

    planned = db.query(func.count(Project.project_id)).filter(
        Project.project_status == "PLANNED"
    ).scalar() or 0

    return {
        "total_projects": total,
        "completed_projects": completed,
        "in_progress_projects": in_progress,
        "planned_projects": planned
    }


# ATTENDANCE REPORT

@router.get("/attendance", response_model=AttendanceReport)
def attendance_report(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR"))
):
    total = db.query(func.count(Attendance.attendance_id)).scalar() or 0

    present = db.query(func.count(Attendance.attendance_id)).filter(
        Attendance.attendance_status == "PRESENT"
    ).scalar() or 0

    absent = db.query(func.count(Attendance.attendance_id)).filter(
        Attendance.attendance_status == "ABSENT"
    ).scalar() or 0

    average_hours = db.query(
        func.avg(Attendance.total_working_hours)
    ).scalar()

    return {
        "total_records": total,
        "present_count": present,
        "absent_count": absent,
        "average_working_hours": average_hours
    }


# TASK REPORT

@router.get("/tasks", response_model=TaskReport)
def task_report(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    total = db.query(func.count(Task.task_id)).scalar() or 0

    completed = db.query(func.count(Task.task_id)).filter(
        Task.task_status == "COMPLETED"
    ).scalar() or 0

    in_progress = db.query(func.count(Task.task_id)).filter(
        Task.task_status == "IN_PROGRESS"
    ).scalar() or 0

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "pending_tasks": total - completed - in_progress,
        "in_progress_tasks": in_progress
    }



# FINANCIAL REPORT

@router.get("/finance", response_model=FinancialReport)
def financial_report(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "FINANCE"))
):
    # Exclude DRAFT invoices from invoiced revenue
    invoice_total = db.query(
        func.coalesce(func.sum(Invoice.total_amount), 0)
    ).filter(
        Invoice.invoice_status != "DRAFT"
    ).scalar()

    # Actual payments received
    payments_total = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).filter(
        Payment.payment_status == "COMPLETED"
    ).scalar()

    # Approved expenses
    expenses_total = db.query(
        func.coalesce(func.sum(Expense.amount), 0)
    ).filter(
        Expense.approval_status == "APPROVED"
    ).scalar()

    return {
        "total_invoice_amount": invoice_total,
        "total_payments_received": payments_total,
        "total_expenses": expenses_total
    }

