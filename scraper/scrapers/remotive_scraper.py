"""
remotive_scraper.py — Uses Remotive API to get software jobs reliably
"""

import requests
import logging
from bs4 import BeautifulSoup
from .base_scraper import BaseScraper

logger = logging.getLogger(__name__)


class RemotiveScraper(BaseScraper):
    """Fetches real remote developer jobs from Remotive API."""

    SOURCE_NAME = "remotive.com"
    API_URL = "https://remotive.com/api/remote-jobs?category=software-dev&limit=50"

    def scrape(self) -> list[dict]:
        all_jobs = []
        try:
            logger.info(f"[Remotive] Fetching jobs from API...")
            response = requests.get(self.API_URL, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            jobs = data.get("jobs", [])
            for job in jobs:
                # Clean HTML from description
                desc_html = job.get("description", "")
                desc_text = BeautifulSoup(desc_html, "html.parser").get_text(separator=" ", strip=True)
                
                # Format job dict
                formatted = self.make_job(
                    title=job.get("title", ""),
                    company=job.get("company_name", ""),
                    location=job.get("candidate_required_location", "Remote"),
                    source=self.SOURCE_NAME,
                    source_url=job.get("url", ""),
                    job_type=job.get("job_type", "full-time").replace("_", "-"),
                    description=desc_text[:15000],  # Limit size
                    skills=job.get("tags", []),
                    salary_range=job.get("salary", ""),
                    posted_at=job.get("publication_date")
                )
                all_jobs.append(formatted)
                
            logger.info(f"[Remotive] Successfully fetched {len(all_jobs)} jobs!")
            
        except Exception as e:
            logger.error(f"[Remotive] API error: {e}")
            
        return all_jobs
