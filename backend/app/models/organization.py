
from sqlalchemy import Column, BigInteger, String, Text, ForeignKey
from app.database.connection import Base


class Department(Base):
    __tablename__ = "departments"

    department_id = Column(BigInteger, primary_key=True, index=True)
    department_name = Column(String(100), nullable=False, unique=True)
    description = Column(Text)


class Designation(Base):
    __tablename__ = "designations"

    designation_id = Column(BigInteger, primary_key=True, index=True)
    designation_name = Column(String(100), nullable=False)
    department_id = Column(
        BigInteger,
        ForeignKey("departments.department_id"),
        nullable=False
    )
    description = Column(Text)


class Role(Base):
    __tablename__ = "roles"

    role_id = Column(BigInteger, primary_key=True, index=True)
    role_name = Column(String(100), nullable=False, unique=True)
    description = Column(Text)


class Permission(Base):
    __tablename__ = "permissions"

    permission_id = Column(BigInteger, primary_key=True, index=True)
    permission_name = Column(String(150), nullable=False, unique=True)
    module_name = Column(String(100), nullable=False)
    description = Column(Text)
