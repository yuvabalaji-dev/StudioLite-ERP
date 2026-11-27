
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.projects import (
    Project,
    ProjectMember,
    ProjectMilestone,
    ResourceAllocation
)
from app.models.employee import Employee
from app.models.CRM import Client
from app.schemas.project import (
    ProjectCreate,
    ProjectResponse,
    ProjectMemberCreate,
    ProjectMemberResponse,
    MilestoneCreate,
    MilestoneResponse,
    ResourceAllocationCreate,
    ResourceAllocationResponse
)
from app.core.rbac import require_roles


router = APIRouter(
    prefix="/api/projects",
    tags=["Project Management"]
)


@router.post("/", response_model=ProjectResponse,
             status_code=status.HTTP_201_CREATED)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    if data.start_date and data.end_date and data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="Invalid project date range")

    if db.query(Project).filter(
        Project.project_code == data.project_code
    ).first():
        raise HTTPException(status_code=400, detail="Project code already exists")

    if data.client_id is not None and not db.query(Client).filter(
        Client.client_id == data.client_id
    ).first():
        raise HTTPException(status_code=404, detail="Client not found")

    if data.project_manager_id is not None and not db.query(Employee).filter(
        Employee.employee_id == data.project_manager_id
    ).first():
        raise HTTPException(status_code=404, detail="Project manager not found")

    project = Project(**data.model_dump())

    db.add(project)
    db.commit()
    db.refresh(project)

    return project


@router.get("/", response_model=list[ProjectResponse])
def get_projects(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER", "EMPLOYEE"))
):
    return db.query(Project).order_by(Project.project_id.desc()).all()


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER", "EMPLOYEE"))
):
    project = db.query(Project).filter(Project.project_id == project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    project = db.query(Project).filter(Project.project_id == project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if data.start_date and data.end_date and data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="Invalid project date range")

    duplicate = db.query(Project).filter(
        Project.project_code == data.project_code,
        Project.project_id != project_id
    ).first()

    if duplicate:
        raise HTTPException(status_code=400, detail="Project code already exists")

    for field, value in data.model_dump().items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    return project


@router.post("/{project_id}/members",
             response_model=ProjectMemberResponse,
             status_code=status.HTTP_201_CREATED)
def add_project_member(
    project_id: int,
    data: ProjectMemberCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    project = db.query(Project).filter(Project.project_id == project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    employee = db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    existing = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.employee_id == data.employee_id,
        ProjectMember.member_status == "ACTIVE"
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Employee already assigned")

    member = ProjectMember(
        project_id=project_id,
        employee_id=data.employee_id,
        project_role=data.project_role,
        member_status="ACTIVE"
    )

    db.add(member)
    db.commit()
    db.refresh(member)

    return member


@router.get("/{project_id}/members",
            response_model=list[ProjectMemberResponse])
def get_project_members(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER", "EMPLOYEE"))
):
    if not db.query(Project).filter(Project.project_id == project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")

    return db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id
    ).all()


@router.post("/{project_id}/milestones",
             response_model=MilestoneResponse,
             status_code=status.HTTP_201_CREATED)
def create_milestone(
    project_id: int,
    data: MilestoneCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    if not db.query(Project).filter(Project.project_id == project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")

    milestone = ProjectMilestone(
        project_id=project_id,
        **data.model_dump(),
        milestone_status="PENDING"
    )

    db.add(milestone)
    db.commit()
    db.refresh(milestone)

    return milestone


@router.get("/{project_id}/milestones",
            response_model=list[MilestoneResponse])
def get_milestones(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER", "EMPLOYEE"))
):
    if not db.query(Project).filter(Project.project_id == project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")

    return db.query(ProjectMilestone).filter(
        ProjectMilestone.project_id == project_id
    ).all()


@router.post("/{project_id}/resources",
             response_model=ResourceAllocationResponse,
             status_code=status.HTTP_201_CREATED)
def allocate_resource(
    project_id: int,
    data: ResourceAllocationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    if not db.query(Project).filter(Project.project_id == project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")

    if not db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first():
        raise HTTPException(status_code=404, detail="Employee not found")

    if data.start_date and data.end_date and data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="Invalid allocation date range")

    allocation = ResourceAllocation(
        project_id=project_id,
        **data.model_dump(),
        allocation_status="ACTIVE"
    )

    db.add(allocation)
    db.commit()
    db.refresh(allocation)

    return allocation


@router.get("/{project_id}/resources",
            response_model=list[ResourceAllocationResponse])
def get_resources(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "HR", "PROJECT_MANAGER"))
):
    if not db.query(Project).filter(Project.project_id == project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")

    return db.query(ResourceAllocation).filter(
        ResourceAllocation.project_id == project_id
    ).all()
