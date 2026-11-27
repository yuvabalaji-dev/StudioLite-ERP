
from sqlalchemy import (
    Column, BigInteger, String, Text, Date, Time,
    DateTime, DECIMAL, Boolean, ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class Employee(Base):
    __tablename__ = "employees"

    employee_id = Column(BigInteger, primary_key=True, index=True)
    user_id = Column(BigInteger, ForeignKey("users.user_id"), unique=True)
    employee_code = Column(String(50), nullable=False, unique=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100))
    date_of_birth = Column(Date)
    gender = Column(String(20))
    phone = Column(String(20))
    email = Column(String(150))
    address = Column(Text)
    date_of_joining = Column(Date, nullable=False)
    employment_status = Column(String(30), default="ACTIVE")
    department_id = Column(BigInteger, ForeignKey("departments.department_id"))
    designation_id = Column(BigInteger, ForeignKey("designations.designation_id"))
    reporting_manager_id = Column(BigInteger, ForeignKey("employees.employee_id"))
    created_at = Column(DateTime, server_default=func.current_timestamp())
    updated_at = Column(DateTime, onupdate=func.current_timestamp())


class Attendance(Base):
    __tablename__ = "attendance"

    attendance_id = Column(BigInteger, primary_key=True, index=True)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    attendance_date = Column(Date, nullable=False)
    check_in = Column(Time)
    check_out = Column(Time)
    total_working_hours = Column(DECIMAL(5, 2))
    attendance_status = Column(String(30), default="PRESENT")
    remarks = Column(Text)


class LeaveType(Base):
    __tablename__ = "leave_types"

    leave_type_id = Column(BigInteger, primary_key=True, index=True)
    leave_type_name = Column(String(100), nullable=False, unique=True)
    annual_allowance = Column(DECIMAL(5, 2))
    description = Column(Text)
    is_paid = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    leave_request_id = Column(BigInteger, primary_key=True, index=True)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    leave_type_id = Column(BigInteger, ForeignKey("leave_types.leave_type_id"), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    total_days = Column(DECIMAL(5, 2), nullable=False)
    reason = Column(Text)
    request_status = Column(String(30), default="PENDING")
    applied_at = Column(DateTime, server_default=func.current_timestamp())


class LeaveApproval(Base):
    __tablename__ = "leave_approvals"

    approval_id = Column(BigInteger, primary_key=True, index=True)
    leave_request_id = Column(BigInteger, ForeignKey("leave_requests.leave_request_id"), nullable=False)
    approver_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    approval_status = Column(String(30), nullable=False)
    comments = Column(Text)
    approved_at = Column(DateTime)


class PerformanceReview(Base):
    __tablename__ = "performance_reviews"

    review_id = Column(BigInteger, primary_key=True, index=True)
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    reviewer_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    review_period_start = Column(Date)
    review_period_end = Column(Date)
    rating = Column(DECIMAL(3, 2))
    strengths = Column(Text)
    improvement_areas = Column(Text)
    feedback = Column(Text)
    review_date = Column(Date)
