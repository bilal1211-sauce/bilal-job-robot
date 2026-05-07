"""
base_scraper.py — Abstract base class for all scrapers

Every site-specific scraper extends this class.
Provides:
  - Rate limiting between requests
  - Retry logic with exponential backoff
  - Rotating User-Agent headers
  - Standardized job dict structure
"""

import time
import random
import logging
from abc import ABC, abstractmethod

import requests
from fake_useragent import UserAgent

logger = logging.getLogger(__name__)


class BaseScraper(ABC):
    """Abstract base scraper — extend this for each job site."""

    SOURCE_NAME: str = "unknown"   # Override in subclass

    # Rate limiting — be polite to servers
    MIN_DELAY = 2.0   # seconds between requests
    MAX_DELAY = 5.0

    # Retry settings
    MAX_RETRIES = 3
    RETRY_BACKOFF = 2.0   # exponential base

    def __init__(self):
        self._ua = UserAgent()
        self.session = requests.Session()

    def _get_headers(self) -> dict:
        """Return headers with a fresh random User-Agent."""
        return {
            "User-Agent":      self._ua.random,
            "Accept":          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Accept-Encoding": "gzip, deflate, br",
            "DNT":             "1",
            "Connection":      "keep-alive",
        }

    def _polite_sleep(self):
        """Sleep a random duration to avoid rate limiting."""
        delay = random.uniform(self.MIN_DELAY, self.MAX_DELAY)
        time.sleep(delay)

    def _fetch(self, url: str) -> requests.Response | None:
        """
        Fetch a URL with retry logic and exponential backoff.
        Returns the response or None on permanent failure.
        """
        for attempt in range(1, self.MAX_RETRIES + 1):
            try:
                self._polite_sleep()
                response = self.session.get(
                    url,
                    headers=self._get_headers(),
                    timeout=15,
                )
                response.raise_for_status()
                return response

            except requests.exceptions.HTTPError as e:
                status = e.response.status_code if e.response else 0
                if status == 429:
                    wait = self.RETRY_BACKOFF ** attempt * 10
                    logger.warning(f"[{self.SOURCE_NAME}] Rate limited. Waiting {wait}s...")
                    time.sleep(wait)
                elif status in (403, 404):
                    logger.warning(f"[{self.SOURCE_NAME}] HTTP {status} for {url}. Skipping.")
                    return None
                else:
                    logger.error(f"[{self.SOURCE_NAME}] HTTP error {status} on attempt {attempt}: {e}")

            except requests.exceptions.RequestException as e:
                wait = self.RETRY_BACKOFF ** attempt
                logger.warning(f"[{self.SOURCE_NAME}] Request failed (attempt {attempt}/{self.MAX_RETRIES}): {e}. Retrying in {wait}s...")
                time.sleep(wait)

        logger.error(f"[{self.SOURCE_NAME}] All {self.MAX_RETRIES} attempts failed for {url}")
        return None

    @staticmethod
    def make_job(
        title: str,
        company: str,
        location: str,
        source: str,
        source_url: str,
        job_type: str = "full-time",
        description: str = None,
        skills: list = None,
        salary_range: str = None,
        posted_at=None,
    ) -> dict:
        """
        Create a standardized job dictionary.
        All scrapers must return jobs in this format.
        """
        return {
            "title":        title.strip()[:255]   if title   else "",
            "company":      company.strip()[:255] if company else "Unknown",
            "location":     location.strip()[:255]if location else "Pakistan",
            "job_type":     job_type if job_type in
                            ("full-time","part-time","internship","remote","contract")
                            else "full-time",
            "description":  description,
            "skills":       skills or [],
            "salary_range": salary_range,
            "source":       source,
            "source_url":   source_url[:500] if source_url else "",
            "posted_at":    posted_at,
        }

    @abstractmethod
    def scrape(self) -> list[dict]:
        """
        Perform the scrape and return a list of job dicts.
        Must be implemented by each subclass.
        """
        ...
