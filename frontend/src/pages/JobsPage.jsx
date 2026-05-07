/**
 * JobsPage.jsx — Job listings with filters and infinite scroll
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { fetchJobs, fetchFilterOptions } from '../services/jobsService';
import JobCard from '../components/ui/JobCard';
import useDebounce from '../hooks/useDebounce';

const SKELETON_COUNT = 6;

const JobSkeleton = () => (
  <div className="glass-card" style={{ padding: 24 }}>
    <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
      <div className="skeleton" style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 12, width: '40%' }} />
      </div>
    </div>
    <div className="skeleton" style={{ height: 18, width: '80%', marginBottom: 12 }} />
    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
      <div className="skeleton" style={{ height: 22, width: 80, borderRadius: 999 }} />
      <div className="skeleton" style={{ height: 22, width: 60, borderRadius: 999 }} />
    </div>
    <div className="skeleton" style={{ height: 38, borderRadius: 10, marginTop: 8 }} />
  </div>
);

const JobsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter state
  const [search,   setSearch]   = useState(searchParams.get('search')   || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [jobType,  setJobType]  = useState(searchParams.get('jobType')  || '');
  const [skill,    setSkill]    = useState(searchParams.get('skill')    || '');

  // Data state
  const [jobs,       setJobs]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [loadingMore,setLoadingMore]= useState(false);
  const [page,       setPage]       = useState(1);
  const [hasMore,    setHasMore]    = useState(true);
  const [filterOpts, setFilterOpts] = useState({ locations: [], jobTypes: [] });

  const debouncedSearch   = useDebounce(search,   400);
  const debouncedLocation = useDebounce(location, 400);
  const observerRef = useRef();
  const sentinelRef = useRef();

  // Load filter dropdown options once
  useEffect(() => {
    fetchFilterOptions()
      .then((r) => setFilterOpts(r.data || {}))
      .catch(() => {});
  }, []);

  // Reset and reload when filters change
  useEffect(() => {
    setJobs([]);
    setPage(1);
    setHasMore(true);
    loadJobs(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, debouncedLocation, jobType, skill]);

  const loadJobs = useCallback(async (pageNum, reset = false) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await fetchJobs({
        search:   debouncedSearch,
        location: debouncedLocation,
        jobType,
        skill,
        page:     pageNum,
        limit:    12,
      });

      const newJobs = res.data || [];
      const meta    = res.meta || {};

      setJobs((prev) => reset || pageNum === 1 ? newJobs : [...prev, ...newJobs]);
      setHasMore(meta.hasNextPage || false);
    } catch {
      // Error handled globally
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedSearch, debouncedLocation, jobType, skill]);

  // Infinite scroll observer
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && hasMore && !loadingMore && !loading) {
        const nextPage = page + 1;
        setPage(nextPage);
        loadJobs(nextPage);
      }
    }, { threshold: 0.5 });

    if (sentinelRef.current) observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [hasMore, loadingMore, loading, page, loadJobs]);

  const clearFilters = () => {
    setSearch(''); setLocation(''); setJobType(''); setSkill('');
  };

  const hasFilters = search || location || jobType || skill;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px' }}>

      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 36 }}>
        <h1 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 'clamp(1.5rem, 3vw, 2.2rem)', marginBottom: 8 }}>
          🔍 Browse <span className="gradient-text">All Jobs</span>
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Automatically scraped and updated every 24 hours
        </p>
      </motion.div>

      {/* Search + Filters */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="glass-card"
        style={{ padding: '20px 24px', marginBottom: 28 }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <input
            className="input-field"
            placeholder="🔍 Search title, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input
            className="input-field"
            placeholder="📍 Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <select
            className="input-field"
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            style={{ cursor: 'pointer' }}
          >
            <option value="">All Types</option>
            {['full-time','part-time','internship','remote','contract'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            className="input-field"
            placeholder="🛠 Skill (React, Python...)"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
          />
        </div>

        {hasFilters && (
          <button onClick={clearFilters} style={{ marginTop: 12, background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500 }}>
            ✕ Clear all filters
          </button>
        )}
      </motion.div>

      {/* Job Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => <JobSkeleton key={i} />)}
        </div>
      ) : jobs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--color-text-muted)' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🤷</div>
          <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>No jobs found matching your filters.</p>
          <button onClick={clearFilters} className="btn-ghost" style={{ marginTop: 20 }}>Clear Filters</button>
        </div>
      ) : (
        <>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-subtle)', marginBottom: 16 }}>
            Showing {jobs.length} job{jobs.length !== 1 ? 's' : ''}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
            <AnimatePresence>
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </AnimatePresence>
          </div>

          {/* Infinite scroll sentinel */}
          <div ref={sentinelRef} style={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 20 }}>
            {loadingMore && <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>Loading more jobs...</p>}
            {!hasMore && jobs.length > 0 && <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.82rem' }}>You've seen all available jobs 🎉</p>}
          </div>
        </>
      )}
    </div>
  );
};

export default JobsPage;
