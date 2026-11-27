
from sqlalchemy import (
    Column, BigInteger, String, Text, Date,
    DateTime, DECIMAL, Boolean, ForeignKey
)
from sqlalchemy.sql import func

from app.database.connection import Base


class Client(Base):
    __tablename__ = "clients"

    client_id = Column(BigInteger, primary_key=True, index=True)
    client_code = Column(String(50), nullable=False, unique=True)
    company_name = Column(String(150), nullable=False)
    industry = Column(String(100))
    email = Column(String(150))
    phone = Column(String(20))
    website = Column(String(255))
    address = Column(Text)
    client_status = Column(String(30), default="ACTIVE")
    created_at = Column(DateTime, server_default=func.current_timestamp())


class Lead(Base):
    __tablename__ = "leads"

    lead_id = Column(BigInteger, primary_key=True, index=True)
    lead_name = Column(String(150), nullable=False)
    company_name = Column(String(150))
    email = Column(String(150))
    phone = Column(String(20))
    source = Column(String(100))
    assigned_to = Column(BigInteger, ForeignKey("employees.employee_id"))
    lead_status = Column(String(30), default="NEW")
    estimated_value = Column(DECIMAL(12, 2))
    converted_client_id = Column(BigInteger, ForeignKey("clients.client_id"))


class ClientContact(Base):
    __tablename__ = "client_contacts"

    contact_id = Column(BigInteger, primary_key=True, index=True)
    client_id = Column(BigInteger, ForeignKey("clients.client_id"), nullable=False)
    contact_name = Column(String(150), nullable=False)
    designation = Column(String(100))
    email = Column(String(150))
    phone = Column(String(20))
    is_primary = Column(Boolean, default=False)


class CommunicationHistory(Base):
    __tablename__ = "communication_history"

    communication_id = Column(BigInteger, primary_key=True, index=True)
    client_id = Column(BigInteger, ForeignKey("clients.client_id"), nullable=False)
    contact_id = Column(BigInteger, ForeignKey("client_contacts.contact_id"))
    employee_id = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    communication_type = Column(String(50))
    subject = Column(String(200))
    communication_notes = Column(Text)
    communication_date = Column(DateTime)


class Proposal(Base):
    __tablename__ = "proposals"

    proposal_id = Column(BigInteger, primary_key=True, index=True)
    proposal_code = Column(String(50), nullable=False, unique=True)
    client_id = Column(BigInteger, ForeignKey("clients.client_id"), nullable=False)
    project_id = Column(BigInteger, ForeignKey("projects.project_id"))
    created_by = Column(BigInteger, ForeignKey("employees.employee_id"), nullable=False)
    proposal_title = Column(String(200), nullable=False)
    description = Column(Text)
    total_amount = Column(DECIMAL(12, 2), default=0)
    valid_until = Column(Date)
    proposal_status = Column(String(30), default="DRAFT")


class ProposalItem(Base):
    __tablename__ = "proposal_items"

    proposal_item_id = Column(BigInteger, primary_key=True, index=True)
    proposal_id = Column(BigInteger, ForeignKey("proposals.proposal_id"), nullable=False)
    item_description = Column(Text, nullable=False)
    quantity = Column(DECIMAL(10, 2), nullable=False)
    unit_price = Column(DECIMAL(12, 2), nullable=False)
    subtotal = Column(DECIMAL(12, 2), nullable=False)
