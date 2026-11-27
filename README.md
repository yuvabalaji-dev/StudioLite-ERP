# Studio Lite ERP

A full-stack Enterprise Resource Planning (ERP) application designed to manage employees, attendance, leave, projects, tasks, clients, finance, communication, and organizational operations through a centralized platform.

## Project Overview

Studio Lite ERP is a web-based management system built to simplify business operations by integrating multiple organizational functions into one application.

The system provides a centralized dashboard, secure authentication, role-based access control, and REST API integration between the frontend and backend.

## Features

### ERP Modules

1. **Admin & Organization Management** – User accounts, roles, and organizational management.
2. **Employee Management** – Employee records and information management.
3. **Attendance Management** – Employee attendance tracking.
4. **Leave Management** – Leave requests and management.
5. **Performance Management** – Employee performance records.
6. **Project Management** – Project creation and team management.
7. **Task & Workflow Management** – Task assignment and workflow tracking.
8. **Client & CRM Management** – Client records and relationship management.
9. **Finance & Accounts** – Financial records and invoice management.
10. **Communication & Notifications** – Organizational communication and notifications.
11. **Reports & Analytics** – Centralized reports and business insights.

### Security Features

- JWT-based authentication.
- Password hashing.
- Role-based access control (RBAC).
- Protected frontend routes.
- Backend authentication and authorization.
- Automatic redirection when a session expires.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React.js, JavaScript |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | MySQL |
| ORM | SQLAlchemy |
| Authentication | JWT |
| API | REST API |
| Version Control | Git, GitHub |

## System Architecture

```text
          USER
            |
            v
     NEXT.JS FRONTEND
       (React.js)
            |
            | REST API
            v
       FASTAPI BACKEND
            |
       +----+----+
       |         |
       v         v
  AUTHENTICATION  BUSINESS LOGIC
   (JWT / RBAC)   (ERP MODULES)
       |         |
       +----+----+
            |
            v
       SQLALCHEMY
            |
            v
       MYSQL DATABASE
```

## Project Structure

```text
StudioLite-ERP/
|
|-- backend/
|   |-- app/
|   |   |-- core/
|   |   |-- database/
|   |   |-- models/
|   |   |-- routers/
|   |   |-- schemas/
|   |   |-- main.py
|   |
|   |-- requirements.txt
|
|-- frontend/
|   |-- app/
|   |   |-- components/
|   |   |-- login/
|   |   |-- employees/
|   |   |-- attendance/
|   |   |-- leave/
|   |   |-- performance/
|   |   |-- projects/
|   |   |-- tasks/
|   |   |-- crm/
|   |   |-- finance/
|   |   |-- communication/
|   |   |-- reports/
|   |
|   |-- lib/
|   |-- package.json
|
|-- .gitignore
|-- README.md
```

## Installation and Setup

### Prerequisites

- Python
- Node.js and npm
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd StudioLite-ERP
```

### 2. Backend Setup

Create and activate a virtual environment:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r backend/requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file in the project root directory.

Configure the following variables:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=studio_lite_erp
SECRET_KEY=your_secure_random_secret_key
```

Use your own database credentials and a securely generated secret key. Never upload your `.env` file to GitHub.

### 4. Database Setup

Create the MySQL database:

```sql
CREATE DATABASE studio_lite_erp;
```

Configure the database connection using the environment variables above.

Ensure the application's database tables are initialized before running the application.

### 5. Start the Backend

From the project root:

```powershell
uvicorn app.main:app --reload --app-dir backend
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 6. Frontend Setup

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL:

`http://localhost:3000`

## Application Access

- Frontend: `http://localhost:3000`
- Backend: `http://127.0.0.1:8000`
- API Documentation: `http://127.0.0.1:8000/docs`

## Future Enhancements

- Docker-based deployment.
- Cloud hosting and production deployment.
- Advanced analytics and reporting.
- Automated testing and CI/CD integration.

## Author

**Yuva Balaji D**

B.Tech – Information Technology

## License

This project is currently intended for educational and portfolio purposes.
