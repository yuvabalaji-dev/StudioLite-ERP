
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import HTMLResponse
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


# ==========================================
# STUDIO LITE ERP - APPLICATION
# ==========================================

app = FastAPI(
    title="Studio Lite ERP",
    description="""
## Enterprise Resource Planning Platform

Manage your complete business operations through one integrated platform.

### Available Modules

- Authentication & Access Control
- Employee Management
- Attendance Management
- Leave Management
- Performance Management
- Project Management
- Tasks & Workflow
- Client & CRM
- Finance & Accounts
- Communication & Notifications
- Reports & Analytics

Select an endpoint below to explore its functionality and test API requests.
    """,
    version="1.0.0",
    docs_url=None,
    redoc_url=None
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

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


# ==========================================
# API ROUTERS
# ==========================================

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


# ==========================================
# CUSTOM API DOCUMENTATION
# ==========================================

@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui():

    swagger_html = get_swagger_ui_html(
        openapi_url=app.openapi_url,
        title="Studio Lite ERP | API Documentation",
        swagger_ui_parameters={
            "docExpansion": "none",
            "filter": True,
            "displayRequestDuration": True,
            "persistAuthorization": True,
            "tryItOutEnabled": True,
            "defaultModelsExpandDepth": -1
        }
    )

    html_content = swagger_html.body.decode("utf-8")

    custom_css = """
    <style>

        /* --------------------------------
           GLOBAL DESIGN
        -------------------------------- */

        body {
            background: #f8fafc !important;
            font-family: Inter, -apple-system, BlinkMacSystemFont,
                         "Segoe UI", sans-serif !important;
        }

        .swagger-ui {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px 24px;
        }

        /* --------------------------------
           HIDE DEFAULT ELEMENTS
        -------------------------------- */

        .swagger-ui .topbar {
            display: none !important;
        }

        .swagger-ui .info .title small,
        .swagger-ui .info .title .version,
        .swagger-ui .info .base-url,
        .swagger-ui .info .title .version-stamp {
            display: none !important;
        }

        .swagger-ui .info .title small pre {
            display: none !important;
        }

        /* --------------------------------
           HEADER
        -------------------------------- */

        .swagger-ui .info {
            margin: 20px 0 35px;
            padding: 30px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
        }

        .swagger-ui .info .title {
            font-size: 30px;
            font-weight: 750;
            letter-spacing: -1px;
            color: #111827;
        }

        .swagger-ui .info p,
        .swagger-ui .info li {
            color: #64748b;
            font-size: 14px;
            line-height: 1.8;
        }

        .swagger-ui .info h2 {
            color: #1e293b;
            font-size: 17px;
            margin-top: 24px;
        }

        /* --------------------------------
           SEARCH BAR
        -------------------------------- */

        .swagger-ui .filter-container {
            margin: 20px 0;
        }

        .swagger-ui .filter-container input {
            width: 100%;
            max-width: 450px;
            height: 42px;
            padding: 10px 14px;
            border: 1px solid #e2e8f0;
            border-radius: 9px;
            background: #ffffff;
            font-size: 13px;
            box-shadow: none;
        }

        .swagger-ui input:focus {
            border-color: #6366f1 !important;
            outline: none;
            box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12) !important;
        }

        /* --------------------------------
           API GROUPS
        -------------------------------- */

        .swagger-ui .opblock-tag {
            margin: 24px 0 12px;
            padding: 14px 16px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            color: #1e293b;
            font-size: 16px;
            font-weight: 700;
        }

        .swagger-ui .opblock-tag:hover {
            background: #f1f5f9;
        }

        .swagger-ui .opblock-tag small {
            color: #94a3b8;
            font-size: 12px;
        }

        /* --------------------------------
           ENDPOINT CARDS
        -------------------------------- */

        .swagger-ui .opblock {
            margin: 10px 0;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.035);
        }

        .swagger-ui .opblock .opblock-summary {
            padding: 10px 14px;
        }

        .swagger-ui .opblock .opblock-summary-description {
            color: #334155;
            font-size: 13px;
        }

        .swagger-ui .opblock .opblock-summary-method {
            min-width: 75px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 750;
        }

        .swagger-ui .opblock.is-open {
            border-radius: 10px;
        }

        /* --------------------------------
           REQUEST / RESPONSE SECTIONS
        -------------------------------- */

        .swagger-ui .opblock-body {
            background: #ffffff;
        }

        .swagger-ui .opblock-section-header {
            background: #f8fafc;
            box-shadow: none;
        }

        .swagger-ui .opblock-section-header h4 {
            color: #334155;
            font-size: 13px;
            font-weight: 700;
        }

        .swagger-ui table thead tr td,
        .swagger-ui table thead tr th {
            color: #475569;
            font-size: 12px;
        }

        .swagger-ui table tbody tr td {
            font-size: 13px;
        }

        /* --------------------------------
           BUTTONS
        -------------------------------- */

        .swagger-ui .btn {
            border-radius: 7px;
            font-weight: 600;
            transition: all 0.2s ease;
        }

        .swagger-ui .btn.execute {
            background: #4f46e5;
            border-color: #4f46e5;
        }

        .swagger-ui .btn.execute:hover {
            background: #4338ca;
        }

        .swagger-ui .btn.authorize {
            color: #4f46e5;
            border-color: #c7d2fe;
        }

        .swagger-ui .btn.authorize svg {
            fill: #4f46e5;
        }

        /* --------------------------------
           INPUTS AND CODE BLOCKS
        -------------------------------- */

        .swagger-ui input,
        .swagger-ui select,
        .swagger-ui textarea {
            border-radius: 7px;
        }

        .swagger-ui .highlight-code,
        .swagger-ui .microlight {
            border-radius: 8px;
        }

        .swagger-ui .model-box {
            background: #f8fafc;
            border-radius: 8px;
        }

        /* --------------------------------
           HIDE MODELS SECTION
        -------------------------------- */

        .swagger-ui section.models {
            display: none !important;
        }

        /* --------------------------------
           RESPONSIVE DESIGN
        -------------------------------- */

        @media (max-width: 768px) {
            .swagger-ui {
                padding: 12px;
            }

            .swagger-ui .info {
                padding: 20px;
            }

            .swagger-ui .info .title {
                font-size: 23px;
            }

            .swagger-ui .opblock .opblock-summary {
                padding: 8px;
            }
        }

    </style>
    """

    html_content = html_content.replace(
        "</head>",
        custom_css + "</head>"
    )

    return HTMLResponse(content=html_content)


# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/", tags=["System"])
def home():
    return {
        "message": "Welcome to Studio Lite ERP API",
        "status": "Running"
    }


# ==========================================
# DATABASE HEALTH CHECK
# ==========================================

@app.get("/health", tags=["System"])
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
