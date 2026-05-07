"""
db.py — MySQL connector for Python scraper

Uses mysql-connector-python with connection pooling.
All inserts use parameterized queries to prevent SQL injection.
"""

import os
import mysql.connector
from mysql.connector import pooling
from dotenv import load_dotenv

load_dotenv()

# ── Connection Pool ─────────────────────────────────────────────────────
_pool = pooling.MySQLConnectionPool(
    pool_name="scraper_pool",
    pool_size=3,                      # small pool — scraper is sequential
    host=os.getenv("DB_HOST", "localhost"),
    port=int(os.getenv("DB_PORT", 3306)),
    user=os.getenv("DB_USER", "root"),
    password=os.getenv("DB_PASSWORD", ""),
    database=os.getenv("DB_NAME", "bilal_job_robot"),
    charset="utf8mb4",
    collation="utf8mb4_unicode_ci",
    time_zone="+00:00",
)


def get_connection():
    """Get a connection from the pool."""
    return _pool.get_connection()


def insert_job(job: dict) -> bool:
    """
    Insert a job if it doesn't already exist (deduplication via UNIQUE key).

    Returns True if inserted, False if it was a duplicate.

    job dict keys:
        title, company, location, job_type, description,
        skills (list), salary_range, source, source_url, posted_at
    """
    import json

    sql = """
        INSERT IGNORE INTO jobs
            (title, company, location, job_type, description,
             skills, salary_range, source, source_url, posted_at)
        VALUES
            (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    params = (
        job.get("title")[:255],
        job.get("company")[:255],
        job.get("location", "Pakistan")[:255],
        job.get("job_type", "full-time"),
        job.get("description"),
        json.dumps(job.get("skills", [])),
        job.get("salary_range"),
        job.get("source")[:100],
        job.get("source_url")[:500],
        job.get("posted_at"),
    )

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params)
        conn.commit()
        inserted = cursor.rowcount > 0
        cursor.close()
        return inserted
    finally:
        conn.close()


def log_scrape(source: str, jobs_found: int, jobs_inserted: int,
               status: str = "success", error_message: str = None):
    """Insert a row into scrape_logs for auditing."""
    sql = """
        INSERT INTO scrape_logs
            (source, jobs_found, jobs_inserted, status, error_message)
        VALUES (%s, %s, %s, %s, %s)
    """
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, (source, jobs_found, jobs_inserted, status, error_message))
        conn.commit()
        cursor.close()
    finally:
        conn.close()
