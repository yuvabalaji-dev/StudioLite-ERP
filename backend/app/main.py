
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database.connection import engine, Base
import app.models

from app.routers.auth import router as auth_router
from app.routers.employee import router as employees_router
from app.routers.attendance import router as attendance_router
from app.routers.leave import router as leave_router
from app.routers.performance import router as performance_router
from app.routers.project import router as projects_router
from app.routers.tasks import router as tasks_router
from app.routers.CRM import router as crm_router
from app.routers.finance import router as finance_router
from app.routers.communication import router as communication_router
from app.routers.reports import router as reports_router


app = FastAPI(
    title="Studio Lite ERP API",
    description="Enterprise Resource Planning System",
    version="1.0.0"
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Register API Routers
app.include_router(auth_router)
app.include_router(employees_router)
app.include_router(attendance_router)
app.include_router(leave_router)
app.include_router(performance_router)
app.include_router(projects_router)
app.include_router(tasks_router)
app.include_router(crm_router)
app.include_router(finance_router)
app.include_router(communication_router)
app.include_router(reports_router)


# Root Endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Studio Lite ERP API",
        "status": "Running"
    }


# Database Health Check
@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "Healthy",
            "database": "Connected",
            "registered_tables": len(Base.metadata.tables)
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail={
                "status": "Unhealthy",
                "database": "Unavailable"
            }
        )
