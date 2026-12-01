from app.core.celery_app import celery_app

# Import tasks to ensure they are registered
from app.tasks import email_tasks

if __name__ == "__main__":
    celery_app.start()
