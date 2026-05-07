"""
rozee_scraper.py — Rozee.pk BeautifulSoup scraper

Scrapes software/IT job listings from Rozee.pk.
Uses BeautifulSoup (no JavaScript required on listing pages).

Targets: internships, junior developer roles in Pakistan.
"""

import re
import logging
from bs4 import BeautifulSoup
from .base_scraper import BaseScraper

logger = logging.getLogger(__name__)


class RozeeScraper(BaseScraper):
    """Scraper for Rozee.pk job listings."""

    SOURCE_NAME = "rozee.pk"
    BASE_URL    = "https://www.rozee.pk"

    # Search queries to run — add more keywords as needed
    SEARCH_QUERIES = [
        "software engineer",
        "python developer",
        "react developer",
        "junior developer",
        "software intern",
        "web developer",
    ]

    def scrape(self) -> list[dict]:
        """Scrape jobs from Rozee.pk for all search queries."""
        all_jobs = []
        seen_urls = set()   # deduplicate within this run

        for query in self.SEARCH_QUERIES:
            logger.info(f"[Rozee] Scraping query: '{query}'")
            jobs = self._scrape_query(query, seen_urls)
            all_jobs.extend(jobs)
            logger.info(f"[Rozee] Found {len(jobs)} jobs for '{query}'")

        logger.info(f"[Rozee] Total jobs scraped: {len(all_jobs)}")
        return all_jobs

    def _scrape_query(self, query: str, seen_urls: set) -> list[dict]:
        """Scrape the first 2 pages of results for a query."""
        jobs = []

        for page in range(1, 3):   # pages 1–2 only to avoid overloading
            # Correct Rozee search URL structure
            url = f"{self.BASE_URL}/job/jsearch/?job_title={query.replace(' ', '+')}"
            if page > 1:
                 # Rozee might use different pagination, but let's just stick to page 1 for simplicity if p=page doesn't work.
                 # Let's try appending &p=page just in case
                 url += f"&p={page}"
            response = self._fetch(url)
            if not response:
                break

            soup = BeautifulSoup(response.text, "html.parser")
            page_jobs = self._parse_listing_page(soup, seen_urls)
            jobs.extend(page_jobs)

            # Stop if last page
            if not self._has_next_page(soup):
                break

        return jobs

    def _parse_listing_page(self, soup: BeautifulSoup, seen_urls: set) -> list[dict]:
        """Parse job cards from a Rozee.pk search results page."""
        jobs = []

        # Rozee job cards use class 'job-listing' or 'jpanel'
        cards = soup.select(".job-listing, .jpanel, [class*='job-item']")

        if not cards:
            # Fallback: try common Rozee selectors
            cards = soup.select("li.job, div.job, .jlisting")

        for card in cards:
            try:
                job = self._parse_card(card, seen_urls)
                if job:
                    jobs.append(job)
            except Exception as e:
                logger.debug(f"[Rozee] Error parsing card: {e}")
                continue

        return jobs

    def _parse_card(self, card, seen_urls: set) -> dict | None:
        """Extract fields from a single job card."""
        # Title + URL
        title_el = card.select_one("h2 a, h3 a, .job-title a, a.title")
        if not title_el:
            return None

        title = title_el.get_text(strip=True)
        href  = title_el.get("href", "")
        url   = href if href.startswith("http") else f"{self.BASE_URL}{href}"

        if not url or url in seen_urls:
            return None
        seen_urls.add(url)

        # Company
        company_el = card.select_one(".company-name, .employer, [class*='company']")
        company    = company_el.get_text(strip=True) if company_el else "Unknown"

        # Location
        location_el = card.select_one(".location, [class*='location'], [class*='city']")
        location    = location_el.get_text(strip=True) if location_el else "Pakistan"
        location    = location[:255]

        # Job Type
        type_el  = card.select_one("[class*='job-type'], [class*='type']")
        raw_type = type_el.get_text(strip=True).lower() if type_el else ""
        job_type = self._normalize_type(raw_type)

        # Skills (from tags/badges if present)
        skill_els = card.select(".skills span, .tags span, [class*='skill']")
        skills    = [s.get_text(strip=True) for s in skill_els if s.get_text(strip=True)]

        # Salary
        salary_el    = card.select_one("[class*='salary'], [class*='pay']")
        salary_range = salary_el.get_text(strip=True) if salary_el else None

        return self.make_job(
            title=title,
            company=company,
            location=location,
            source=self.SOURCE_NAME,
            source_url=url,
            job_type=job_type,
            skills=skills,
            salary_range=salary_range,
        )

    @staticmethod
    def _normalize_type(raw: str) -> str:
        """Map raw type string to our enum values."""
        if "intern" in raw:      return "internship"
        if "remote" in raw:      return "remote"
        if "part" in raw:        return "part-time"
        if "contract" in raw:    return "contract"
        return "full-time"

    @staticmethod
    def _has_next_page(soup: BeautifulSoup) -> bool:
        """Check if there is a 'next page' link."""
        return bool(soup.select_one("a[rel='next'], .next-page, [class*='next']"))
