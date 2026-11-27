
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.CRM import (
    Client,
    Lead,
    ClientContact,
    CommunicationHistory,
    Proposal,
    ProposalItem
)
from app.models.employee import Employee
from app.models.projects import Project
from app.schemas.CRM import (
    ClientCreate,
    ClientResponse,
    LeadCreate,
    LeadResponse,
    ClientContactCreate,
    ClientContactResponse,
    CommunicationCreate,
    CommunicationResponse,
    ProposalCreate,
    ProposalResponse,
    ProposalItemCreate,
    ProposalItemResponse
)
from app.core.rbac import require_roles
from app.core.dependencies import get_current_user

router = APIRouter(
    prefix="/api/crm",
    tags=["Client & CRM Management"]
)


# -------------------------
# CLIENT MANAGEMENT
# -------------------------

@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(
    data: ClientCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    existing = db.query(Client).filter(
        Client.client_code == data.client_code
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Client code already exists")

    client = Client(**data.model_dump())

    db.add(client)
    db.commit()
    db.refresh(client)

    return client


@router.get("/clients", response_model=list[ClientResponse])
def get_clients(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Client).order_by(Client.client_id.desc()).all()


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    client = db.query(Client).filter(
        Client.client_id == client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: int,
    data: ClientCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    client = db.query(Client).filter(
        Client.client_id == client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    duplicate = db.query(Client).filter(
        Client.client_code == data.client_code,
        Client.client_id != client_id
    ).first()

    if duplicate:
        raise HTTPException(status_code=400, detail="Client code already exists")

    for key, value in data.model_dump().items():
        setattr(client, key, value)

    db.commit()
    db.refresh(client)

    return client


# -------------------------
# LEAD MANAGEMENT
# -------------------------

@router.post("/leads", response_model=LeadResponse, status_code=201)
def create_lead(
    data: LeadCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    if data.assigned_to:
        employee = db.query(Employee).filter(
            Employee.employee_id == data.assigned_to
        ).first()

        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")

    lead = Lead(**data.model_dump())

    db.add(lead)
    db.commit()
    db.refresh(lead)

    return lead


@router.get("/leads", response_model=list[LeadResponse])
def get_leads(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Lead).order_by(Lead.lead_id.desc()).all()


@router.put("/leads/{lead_id}/status", response_model=LeadResponse)
def update_lead_status(
    lead_id: int,
    lead_status: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    lead = db.query(Lead).filter(Lead.lead_id == lead_id).first()

    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    allowed_statuses = {
        "NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT",
        "CONVERTED", "LOST"
    }

    new_status = lead_status.upper()

    if new_status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid lead status")

    lead.lead_status = new_status

    db.commit()
    db.refresh(lead)

    return lead


@router.post("/leads/{lead_id}/convert", response_model=ClientResponse)
def convert_lead_to_client(
    lead_id: int,
    client_code: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    lead = db.query(Lead).filter(Lead.lead_id == lead_id).first()

    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    if lead.converted_client_id:
        raise HTTPException(status_code=400, detail="Lead already converted")

    if lead.lead_status == "LOST":
        raise HTTPException(status_code=400, detail="Lost lead cannot be converted")

    existing = db.query(Client).filter(
        Client.client_code == client_code
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Client code already exists")

    client = Client(
        client_code=client_code,
        company_name=lead.company_name or lead.lead_name,
        email=lead.email,
        phone=lead.phone,
        client_status="ACTIVE"
    )

    try:
        db.add(client)
        db.flush()

        lead.converted_client_id = client.client_id
        lead.lead_status = "CONVERTED"

        db.commit()
        db.refresh(client)

    except Exception:
        db.rollback()
        raise

    return client


# -------------------------
# CLIENT CONTACTS
# -------------------------

@router.post(
    "/clients/{client_id}/contacts",
    response_model=ClientContactResponse,
    status_code=201
)
def create_client_contact(
    client_id: int,
    data: ClientContactCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    client = db.query(Client).filter(
        Client.client_id == client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    if data.is_primary:
        db.query(ClientContact).filter(
            ClientContact.client_id == client_id
        ).update({"is_primary": False})

    contact = ClientContact(
        client_id=client_id,
        **data.model_dump()
    )

    db.add(contact)
    db.commit()
    db.refresh(contact)

    return contact


@router.get(
    "/clients/{client_id}/contacts",
    response_model=list[ClientContactResponse]
)
def get_client_contacts(
    client_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    client = db.query(Client).filter(
        Client.client_id == client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    return db.query(ClientContact).filter(
        ClientContact.client_id == client_id
    ).all()


# -------------------------
# COMMUNICATION HISTORY
# -------------------------

@router.post(
    "/clients/{client_id}/communications",
    response_model=CommunicationResponse,
    status_code=201
)
def add_communication(
    client_id: int,
    data: CommunicationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    client = db.query(Client).filter(
        Client.client_id == client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    employee = db.query(Employee).filter(
        Employee.employee_id == data.employee_id
    ).first()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    if data.contact_id:
        contact = db.query(ClientContact).filter(
            ClientContact.contact_id == data.contact_id,
            ClientContact.client_id == client_id
        ).first()

        if not contact:
            raise HTTPException(status_code=404, detail="Client contact not found")

    communication = CommunicationHistory(
        client_id=client_id,
        **data.model_dump()
    )

    db.add(communication)
    db.commit()
    db.refresh(communication)

    return communication


@router.get(
    "/clients/{client_id}/communications",
    response_model=list[CommunicationResponse]
)
def get_communications(
    client_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(CommunicationHistory).filter(
        CommunicationHistory.client_id == client_id
    ).order_by(CommunicationHistory.communication_id.desc()).all()


# -------------------------
# PROPOSALS
# -------------------------

@router.post("/proposals", response_model=ProposalResponse, status_code=201)
def create_proposal(
    data: ProposalCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    if db.query(Proposal).filter(
        Proposal.proposal_code == data.proposal_code
    ).first():
        raise HTTPException(status_code=400, detail="Proposal code already exists")

    client = db.query(Client).filter(
        Client.client_id == data.client_id
    ).first()

    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    creator = db.query(Employee).filter(
        Employee.employee_id == data.created_by
    ).first()

    if not creator:
        raise HTTPException(status_code=404, detail="Creator employee not found")

    if data.project_id:
        project = db.query(Project).filter(
            Project.project_id == data.project_id
        ).first()

        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

    proposal = Proposal(**data.model_dump())

    db.add(proposal)
    db.commit()
    db.refresh(proposal)

    return proposal


@router.get("/proposals", response_model=list[ProposalResponse])
def get_proposals(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Proposal).order_by(Proposal.proposal_id.desc()).all()


# -------------------------
# PROPOSAL ITEMS
# -------------------------

@router.post(
    "/proposals/{proposal_id}/items",
    response_model=ProposalItemResponse,
    status_code=201
)
def add_proposal_item(
    proposal_id: int,
    data: ProposalItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    proposal = db.query(Proposal).filter(
        Proposal.proposal_id == proposal_id
    ).first()

    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    subtotal = data.quantity * data.unit_price

    item = ProposalItem(
        proposal_id=proposal_id,
        item_description=data.item_description,
        quantity=data.quantity,
        unit_price=data.unit_price,
        subtotal=subtotal
    )

    proposal.total_amount = (
        Decimal(str(proposal.total_amount or 0)) + subtotal
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    return item


@router.get(
    "/proposals/{proposal_id}/items",
    response_model=list[ProposalItemResponse]
)
def get_proposal_items(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    proposal = db.query(Proposal).filter(
        Proposal.proposal_id == proposal_id
    ).first()

    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    return db.query(ProposalItem).filter(
        ProposalItem.proposal_id == proposal_id
    ).all()


@router.put("/proposals/{proposal_id}/status", response_model=ProposalResponse)
def update_proposal_status(
    proposal_id: int,
    proposal_status: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "PROJECT_MANAGER"))
):
    proposal = db.query(Proposal).filter(
        Proposal.proposal_id == proposal_id
    ).first()

    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")

    allowed_statuses = {
        "DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED"
    }

    new_status = proposal_status.upper()

    if new_status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid proposal status")

    proposal.proposal_status = new_status

    db.commit()
    db.refresh(proposal)

    return proposal
