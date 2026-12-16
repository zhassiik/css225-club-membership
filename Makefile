# Run all commands from the project root.
VENV   := backend/.venv
PY     := $(abspath $(VENV))/bin/python
BACKEND := cd backend &&

.PHONY: install db migrate seed run test lint format

install:  ## create the virtual environment and install dev dependencies
	python3 -m venv $(VENV)
	$(PY) -m pip install --upgrade pip
	$(PY) -m pip install -r backend/requirements-dev.txt

db:  ## create the main and the test databases
	createdb club_membership
	createdb club_membership_test

migrate:  ## apply all Alembic migrations
	$(BACKEND) $(PY) -m alembic upgrade head

seed:  ## fill the database with demo data (removes old data)
	$(BACKEND) $(PY) -m scripts.seed --reset

run:  ## start the dev server on http://127.0.0.1:8000
	$(BACKEND) $(PY) -m uvicorn app.main:app --reload

test:  ## run the test suite on the test database
	$(BACKEND) $(PY) -m pytest

lint:  ## check code style
	$(BACKEND) $(PY) -m ruff check .
	$(BACKEND) $(PY) -m ruff format --check .

format:  ## fix code style
	$(BACKEND) $(PY) -m ruff check --fix .
	$(BACKEND) $(PY) -m ruff format .
