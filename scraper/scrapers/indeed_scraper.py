"""
indeed_scraper.py — Indeed (Pakistan) Selenium scraper

Uses Selenium for dynamic JavaScript-rendered pages.
WebDriver runs headless (no browser window) to save RAM.
"""

import time
import logging
from bs4 import BeautifulSoup
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager
from .base_scraper import BaseScraper

logger = logging.getLogger(__name__)


class IndeedScraper(BaseScraper):
    """
    Selenium-based scraper for Indeed Pakistan.

    NOTE: Indeed has strong anti-bot measures.
    This scraper uses headless Chrome with stealth options.
    If blocked, reduce PAGE_WAIT and add longer delays.
    """

    SOURCE_NAME = "indeed.com"
    BASE_URL    = "https://pk.indeed.com"
    PAGE_WAIT   = 4   # seconds to wait for JS to render

    SEARCH_QUERIES = [
        "software engineer",
        "python developer",
        "react developer",
        "junior developer",
        "software internship",
    ]

    def __init__(self):
        super().__init__()
        self._driver = None

    def _init_driver(self):
        """Initialize headless Chrome with anti-detection options."""
        opts = Options()
        opts.add_argument("--headless=new")         # headless — no UI window
        opts.add_argument("--no-sandbox")
        opts.add_argument("--disable-dev-shm-usage")
        opts.add_argument("--disable-gpu")
        opts.add_argument("--window-size=1920,1080")
        opts.add_argument("--disable-blink-features=AutomationControlled")
        opts.add_experimental_option("excludeSwitches", ["enable-automation"])
        opts.add_experimental_option("useAutomationExtension", False)

        service = Service(ChromeDriverManager().install())
        driver  = webdriver.Chrome(service=service, options=opts)

        # Remove navigator.webdriver property (basic stealth)
        driver.execute_script(
            "Object.defineProperty(navigator, 'webdriver', {get: () => undefined})"
        )

        return driver

    def scrape(self) -> list[dict]:
        """Scrape Indeed Pakistan for all search queries."""
        all_jobs = []
        seen_urls = set()

        try:
            self._driver = self._init_driver()

            for query in self.SEARCH_QUERIES:
                logger.info(f"[Indeed] Scraping: '{query}'")
                jobs = self._scrape_query(query, seen_urls)
                all_jobs.extend(jobs)
                logger.info(f"[Indeed] Found {len(jobs)} jobs for '{query}'")

        except Exception as e:
            logger.error(f"[Indeed] Fatal error: {e}")
        finally:
            if self._driver:
                self._driver.quit()
                self._driver = None

        logger.info(f"[Indeed] Total: {len(all_jobs)}")
        return all_jobs

    def _scrape_query(self, query: str, seen_urls: set) -> list[dict]:
        """Scrape first page of Indeed results for a query."""
        jobs = []
        url  = f"{self.BASE_URL}/jobs?q={query.replace(' ', '+')}&l=Pakistan"

        try:
            self._driver.get(url)

            # Wait for job cards to appear
            WebDriverWait(self._driver, self.PAGE_WAIT).until(
                EC.presence_of_element_located((By.CSS_SELECTOR, ".job_seen_beacon, .resultContent"))
            )
            time.sleep(1.5)  # extra settle time

            soup  = BeautifulSoup(self._driver.page_source, "html.parser")
            cards = soup.select(".job_seen_beacon, .resultContent, [class*='jobsearch-SerpJobCard']")

            for card in cards:
                try:
                    job = self._parse_card(card, seen_urls)
                    if job:
                        jobs.append(job)
                except Exception as e:
                    logger.debug(f"[Indeed] Card parse error: {e}")

        except Exception as e:
            logger.error(f"[Indeed] Error scraping '{query}': {e}")

        return jobs

    def _parse_card(self, card, seen_urls: set) -> dict | None:
        """Parse a single Indeed job card."""
        # Title
        title_el = card.select_one("h2.jobTitle a span, h2 a span[title], .jobTitle span")
        if not title_el:
            return None
        title = title_el.get_text(strip=True)

        # URL
        link_el  = card.select_one("h2.jobTitle a, h2 a")
        href     = link_el.get("href", "") if link_el else ""
        url      = href if href.startswith("http") else f"{self.BASE_URL}{href}"

        if not url or url in seen_urls:
            return None
        seen_urls.add(url)

        # Company
        company_el = card.select_one("[data-testid='company-name'], .companyName")
        company    = company_el.get_text(strip=True) if company_el else "Unknown"

        # Location
        loc_el   = card.select_one("[data-testid='text-location'], .companyLocation")
        location = loc_el.get_text(strip=True) if loc_el else "Pakistan"

        # Salary
        sal_el       = card.select_one(".salary-snippet-container, [data-testid='attribute_snippet_testid']")
        salary_range = sal_el.get_text(strip=True) if sal_el else None

        # Job type
        type_el  = card.select_one(".attribute_snippet, [data-testid='attribute_snippet_testid']")
        raw_type = type_el.get_text(strip=True).lower() if type_el else ""
        job_type = self._infer_type(title, raw_type)

        return self.make_job(
            title=title,
            company=company,
            location=location,
            source=self.SOURCE_NAME,
            source_url=url,
            job_type=job_type,
            salary_range=salary_range,
        )

    @staticmethod
    def _infer_type(title: str, raw_type: str) -> str:
        t = (title + " " + raw_type).lower()
        if "intern" in t:   return "internship"
        if "remote" in t:   return "remote"
        if "part" in t:     return "part-time"
        if "contract" in t: return "contract"
        return "full-time"
