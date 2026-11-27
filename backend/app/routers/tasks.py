
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.tasks import (
    Task,
    TaskComment,
    TaskStatusHistory,
    WorkLog,
    TaskApproval
)
from app.models.projects import Project, ProjectMember
from app.models.employee import Employee
from app.models.accounts import User
from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskStatusUpdate,
    TaskResponse,
    TaskCommentCreate,
    TaskCommentResponse,
    WorkLogCreate,
    WorkLogResponse,
    TaskApprovalCreate,
    TaskApprovalDecision,
    TaskApprovalResponse
)
from app.core.dependencies import get_current_user
from app.core.rbac import require_roles

router = APIRouter(
    prefix="/api/tasks",
    tags=["Task Management"]
)


# -------------------------
# Create Task
# -------------------------

@router.post("/", response_model=TaskResponse, status_code=201)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    project = db.query(Project).filter(
        Project.project_id == task_data.project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    creator = db.query(Employee).filter(
        Employee.employee_id == task_data.created_by
    ).first()

    if not creator:
        raise HTTPException(status_code=404, detail="Creator employee not found")

    if task_data.assigned_to:
        employee = db.query(Employee).filter(
            Employee.employee_id == task_data.assigned_to
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Assigned employee not found")

        member = db.query(ProjectMember).filter(
            ProjectMember.project_id == task_data.project_id,
            ProjectMember.employee_id == task_data.assigned_to,
            ProjectMember.member_status == "ACTIVE"
        ).first()

        if not member:
            raise HTTPException(
                status_code=400,
                detail="Employee is not an active member of this project"
            )

    if task_data.start_date and task_data.due_date:
        if task_data.due_date < task_data.start_date:
            raise HTTPException(
                status_code=400,
                detail="Due date cannot be before start date"
            )

    task = Task(**task_data.model_dump())

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


# -------------------------
# List Tasks
# -------------------------

@router.get("/", response_model=list[TaskResponse])
def get_tasks(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Task).order_by(Task.task_id.desc()).all()


# -------------------------
# Get Task by ID
# -------------------------

@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return task


# -------------------------
# Update Task
# -------------------------

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    updates = task_data.model_dump(exclude_unset=True)

    if "assigned_to" in updates and updates["assigned_to"] is not None:
        employee = db.query(Employee).filter(
            Employee.employee_id == updates["assigned_to"]
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Assigned employee not found")

        member = db.query(ProjectMember).filter(
            ProjectMember.project_id == task.project_id,
            ProjectMember.employee_id == updates["assigned_to"],
            ProjectMember.member_status == "ACTIVE"
        ).first()

        if not member:
            raise HTTPException(status_code=400, detail="Employee is not an active project member")

    new_start = updates.get("start_date", task.start_date)
    new_due = updates.get("due_date", task.due_date)

    if new_start and new_due and new_due < new_start:
        raise HTTPException(status_code=400, detail="Due date cannot be before start date")

    for key, value in updates.items():
        setattr(task, key, value)

    db.commit()
    db.refresh(task)

    return task


# -------------------------
# Update Task Status + History
# -------------------------

@router.put("/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: int,
    status_data: TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER", "EMPLOYEE"))
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    changer = db.query(Employee).filter(
        Employee.employee_id == status_data.changed_by
    ).first()

    if not changer:
        raise HTTPException(status_code=404, detail="Employee not found")

    allowed_statuses = {
        "TODO", "IN_PROGRESS", "IN_REVIEW", "COMPLETED", "CANCELLED"
    }

    new_status = status_data.task_status.upper()

    if new_status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid task status")

    history = TaskStatusHistory(
        task_id=task_id,
        previous_status=task.task_status,
        new_status=new_status,
        changed_by=status_data.changed_by,
        change_reason=status_data.change_reason
    )

    task.task_status = new_status

    if new_status == "COMPLETED":
        task.completed_at = datetime.now()
    else:
        task.completed_at = None

    db.add(history)
    db.commit()
    db.refresh(task)

    return task


# -------------------------
# Add Task Comment
# -------------------------

@router.post("/{task_id}/comments", response_model=TaskCommentResponse, status_code=201)
def add_task_comment(
    task_id: int,
    comment_data: TaskCommentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    user = db.query(User).filter(
        User.user_id == comment_data.user_id
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    comment = TaskComment(
        task_id=task_id,
        user_id=comment_data.user_id,
        comment_text=comment_data.comment_text
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return comment


# -------------------------
# List Task Comments
# -------------------------

@router.get("/{task_id}/comments", response_model=list[TaskCommentResponse])
def get_task_comments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return db.query(TaskComment).filter(
        TaskComment.task_id == task_id
    ).order_by(TaskComment.comment_id.asc()).all()


# -------------------------
# Add Work Log
# -------------------------

@router.post("/{task_id}/work-logs", response_model=WorkLogResponse, status_code=201)
def add_work_log(
    task_id: int,
    log_data: WorkLogCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER", "EMPLOYEE"))
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    employee = db.query(Employee).filter(
        Employee.employee_id == log_data.employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    work_log = WorkLog(
        task_id=task_id,
        employee_id=log_data.employee_id,
        work_date=log_data.work_date,
        hours_worked=log_data.hours_worked,
        description=log_data.description
    )

    db.add(work_log)
    db.commit()
    db.refresh(work_log)

    return work_log


# -------------------------
# Create Task Approval Request
# -------------------------

@router.post("/{task_id}/approvals", response_model=TaskApprovalResponse, status_code=201)
def create_task_approval(
    task_id: int,
    approval_data: TaskApprovalCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    task = db.query(Task).filter(Task.task_id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    approver = db.query(Employee).filter(
        Employee.employee_id == approval_data.approver_id
    ).first()

    if not approver:
        raise HTTPException(status_code=404, detail="Approver employee not found")

    approval = TaskApproval(
        task_id=task_id,
        approver_id=approval_data.approver_id,
        approval_status="PENDING"
    )

    db.add(approval)
    db.commit()
    db.refresh(approval)

    return approval


# -------------------------
# Approve / Reject Task
# -------------------------

@router.put("/approvals/{approval_id}", response_model=TaskApprovalResponse)
def decide_task_approval(
    approval_id: int,
    decision: TaskApprovalDecision,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    approval = db.query(TaskApproval).filter(
        TaskApproval.task_approval_id == approval_id
    ).first()

    if not approval:
        raise HTTPException(status_code=404, detail="Approval request not found")

    if approval.approval_status != "PENDING":
        raise HTTPException(status_code=400, detail="Approval already processed")

    decision_status = decision.approval_status.upper()

    if decision_status not in {"APPROVED", "REJECTED"}:
        raise HTTPException(status_code=400, detail="Status must be APPROVED or REJECTED")

    approval.approval_status = decision_status
    approval.comments = decision.comments
    approval.reviewed_at = datetime.now()

    db.commit()
    db.refresh(approval)

    return approval
