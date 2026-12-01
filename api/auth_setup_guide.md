# FastAPI Auth System - Setup & Execution Guide

This guide provides step-by-step instructions for your team to set up, run, and interact with the FastAPI Authentication System.

## Prerequisites
- **Git** installed
- **Docker** and **Docker Compose** installed

---

## Step 1: Clone the Repository

Clone the project to your local machine:
```bash
git clone <your-repository-url>
cd <repository-directory>
```

---

## Step 2: Configure Environment Variables

Create a file named `.env` in the root of the project and add the database, secret keys, and email configuration:

```env
# General
PROJECT_NAME="FastAPI Auth System"
SECRET_KEY="generate_a_strong_random_secret_key_here"
ALGORITHM="HS256"

# Database & Redis Settings (These match the docker-compose definitions)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=secure_postgres_password
POSTGRES_SERVER=db
POSTGRES_PORT=5432
POSTGRES_DB=auth_db
REDIS_URL="redis://redis:6379/0"

# SMTP Settings (For Password Reset OTPs)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your_company_email@gmail.com"
SMTP_PASSWORD="your_generated_app_password"
```

### 🔑 How to get a Google App Password (`SMTP_PASSWORD`)
To allow the service to send emails (for forgot password OTPs) without using your actual Gmail password:
1. Go to your Google Account -> **Security** tab.
2. Ensure **2-Step Verification** is turned ON.
3. Search for **App passwords** in the top search bar (or find it beneath 2-Step Verification).
4. Create a new App Password (choose "Other (Custom name)" and type "FastAPI App").
5. Google will provide a **16-character password**.
6. Copy this string (without spaces) and paste it as the `SMTP_PASSWORD` in your `.env` file.

---

## Step 3: Run the Application using Docker

You can easily spin up the API, PostgreSQL database, and Redis instance using Docker Compose:

```bash
# Build the images and start the system in the background
docker-compose up -d --build
```

**Helpful Docker Commands:**
- View running containers: `docker-compose ps`
- View API logs: `docker-compose logs -f api`
- Stop the system: `docker-compose down`

Once up, the API is accessible at:
👉 **http://localhost:8000**
👉 Interactive API Docs (Swagger): **http://localhost:8000/docs**

---

## Step 4: Create a Super Admin

Once the database container is up and healthy, you need to initialize your first `SUPER_ADMIN` account to manage the system.

You can execute the admin creation script directly inside the running `api` container. Run this command in your terminal:

```bash
docker-compose exec api python create_super_admin.py
```

The script will prompt you for the credentials:
```text
Enter Super Admin Email: admin@yourcompany.com
Enter Super Admin Password: SecureAdminPassword123!
Super Admin admin@yourcompany.com created successfully!
```

---

## Step 5: Test the Setup

1. Open your browser to **http://localhost:8000/docs**.
2. Scroll to the **`POST /auth/admin/login`** endpoint.
3. Click **Try it out**, enter your new Super Admin email and password, and click **Execute**.
4. You will receive an `access_token` and a `refresh_token`.
5. You can copy the `access_token`, scroll to the top of the page, click the **Authorize** 🔒 button, and paste it in to authenticate the Swagger session!
