
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.employee import Attendance, Employee
from app.schemas.attendance import (
    AttendanceCheckIn,
    AttendanceCheckOut,
    AttendanceResponse
)
from app.core.rbac import require_roles


router = APIRouter(
    prefix="/api/attendance",
    tags=["Attendance Management"]
)


@router.post("/check-in", response_model=AttendanceResponse,
             status_code=status.HTTP_201_CREATED)
def check_in(
    data: AttendanceCheckIn,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "EMPLOYEE"))
):
    employee = db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    existing = db.query(Attendance).filter(
        Attendance.employee_id == data.employee_id,
        Attendance.attendance_date == data.attendance_date
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Attendance already exists for this date")

    record = Attendance(
        employee_id=data.employee_id,
        attendance_date=data.attendance_date,
        check_in=data.check_in,
        attendance_status="PRESENT",
        remarks=data.remarks
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record


@router.post("/{attendance_id}/check-out", response_model=AttendanceResponse)
def check_out(
    attendance_id: int,
    data: AttendanceCheckOut,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "EMPLOYEE"))
):
    record = db.query(Attendance).filter(
        Attendance.attendance_id == attendance_id
    ).first()

    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if record.check_out is not None:
        raise HTTPException(status_code=400, detail="Check-out already recorded")

    if record.check_in is None:
        raise HTTPException(status_code=400, detail="Check-in is missing")

    start = datetime.combine(record.attendance_date, record.check_in)
    end = datetime.combine(record.attendance_date, data.check_out)

    if end <= start:
        raise HTTPException(status_code=400, detail="Check-out must be later than check-in")

    hours = Decimal(str((end - start).total_seconds() / 3600))

    record.check_out = data.check_out
    record.total_working_hours = hours.quantize(Decimal("0.01"))

    db.commit()
    db.refresh(record)

    return record


@router.get("/", response_model=list[AttendanceResponse])
def get_attendance(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    return db.query(Attendance).order_by(
        Attendance.attendance_date.desc()
    ).all()


@router.get("/{employee_id}", response_model=list[AttendanceResponse])
def get_employee_attendance(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER", "EMPLOYEE"))
):
    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    return db.query(Attendance).filter(
        Attendance.employee_id == employee_id
    ).order_by(Attendance.attendance_date.desc()).all()
