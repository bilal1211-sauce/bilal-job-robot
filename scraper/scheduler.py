"""
scheduler.py — APScheduler cron job for automated scraping

Runs the full scraping pipeline every 24 hours.
Also runs once immediately on startup so you see results right away.

Usage:
    python scheduler.py

Leave this running in a separate terminal window.
"""

import logging
import sys
from datetime import datetime
from dotenv import load_dotenv
from apscheduler.schedulers.blocking import BlockingScheduler
from apscheduler.events import EVENT_JOB_ERROR, EVENT_JOB_EXECUTED

from scrapers.remotive_scraper import RemotiveScraper
from db import insert_job, log_scrape

load_dotenv()

# ── Logging setup ───────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    handlers=[
        logging.StreamHandler(sys.stdout),
        # Uncomment to also log to file:
        # logging.FileHandler("scraper.log", encoding="utf-8"),
    ],
)
logger = logging.getLogger("scheduler")


def run_scraper(scraper_class):
    """
    Instantiate and run a scraper, then save results to DB.
    Returns (jobs_found, jobs_inserted).
    """
    scraper   = scraper_class()
    source    = scraper.SOURCE_NAME
    jobs_found    = 0
    jobs_inserted = 0
    status        = "success"
    error_msg     = None

    try:
        logger.info(f"[Scheduler] Starting scraper: {source}")
        jobs = scraper.scrape()
        jobs_found = len(jobs)

        for job in jobs:
            if insert_job(job):
                jobs_inserted += 1

        logger.info(f"[Scheduler] {source}: {jobs_found} found, {jobs_inserted} inserted")

    except Exception as e:
        status    = "failed"
        error_msg = str(e)
        logger.error(f"[Scheduler] {source} scraper failed: {e}", exc_info=True)

    finally:
        log_scrape(source, jobs_found, jobs_inserted, status, error_msg)

    return jobs_found, jobs_inserted


def run_all_scrapers():
    """Run all scrapers sequentially."""
    logger.info(f"\n{'='*60}")
    logger.info(f"[Scheduler] Scrape cycle started at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info(f"{'='*60}")

    scrapers = [RemotiveScraper]
    total_found    = 0
    total_inserted = 0

    for scraper_class in scrapers:
        found, inserted = run_scraper(scraper_class)
        total_found    += found
        total_inserted += inserted

    logger.info(f"[Scheduler] ✅ Cycle complete — {total_found} total found, {total_inserted} new jobs inserted")
    logger.info(f"{'='*60}\n")


# ── APScheduler ─────────────────────────────────────────────────────────
scheduler = BlockingScheduler(timezone="Asia/Karachi")

def on_job_error(event):
    logger.error(f"[Scheduler] Job crashed: {event.exception}")

def on_job_success(event):
    logger.info(f"[Scheduler] Job completed successfully")

scheduler.add_listener(on_job_error,   EVENT_JOB_ERROR)
scheduler.add_listener(on_job_success, EVENT_JOB_EXECUTED)

# Schedule: every 24 hours at 2:00 AM Pakistan time
scheduler.add_job(
    run_all_scrapers,
    trigger="cron",
    hour=2,
    minute=0,
    id="daily_scrape",
    name="Daily Job Scrape",
    misfire_grace_time=3600,   # Allow up to 1h late start
)


if __name__ == "__main__":
    logger.info("🤖 Bilal Job Searching Robot — Scraper Scheduler")
    logger.info("Runs every 24 hours at 2:00 AM PKT")
    logger.info("Running initial scrape now...\n")

    # Run immediately on startup
    run_all_scrapers()

    logger.info("Starting scheduler. Press Ctrl+C to stop.\n")
    try:
        scheduler.start()
    except KeyboardInterrupt:
        logger.info("Scheduler stopped by user.")
