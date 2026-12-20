# Mini Parcel Tracker

A parcel tracking app with a React frontend, a FastAPI backend, PostgreSQL, and Redis.

## Run the project

Install Docker with Docker Compose. From the project root, copy the example environment file if you do not already have a `.env` file.

### PowerShell

```powershell
Copy-Item .env.example .env
docker compose up --build
```

### Command Prompt (cmd)

```bat
copy .env.example .env
docker compose up --build
```

The frontend is available at http://localhost:5173 and the API documentation at http://localhost:8000/docs.

To stop the services, press Ctrl+C and run the following from the project root in either shell.

```powershell
docker compose down
```

PostgreSQL and Redis data remain in Docker volumes when the services stop.

## Run backend tests

Install [uv](https://docs.astral.sh/uv/) and Python 3.12 or newer. From the project root, install the backend dependencies and run pytest.

### PowerShell

```powershell
Set-Location backend
uv sync
uv run pytest
```

### Command Prompt (cmd)

```bat
cd backend
uv sync
uv run pytest
```
