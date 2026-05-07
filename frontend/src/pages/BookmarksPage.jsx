/**
 * BookmarksPage.jsx — Saved jobs for authenticated users
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { fetchBookmarks } from '../services/jobsService';
import JobCard from '../components/ui/JobCard';
import { Link } from 'react-router-dom';

const BookmarksPage = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading,   setLoading]   = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetchBookmarks();
      setBookmarks(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px' }}>
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 36 }}>
        <h1 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 'clamp(1.5rem, 3vw, 2rem)', marginBottom: 6 }}>
          🔖 <span className="gradient-text">Saved Jobs</span>
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
          Jobs you've bookmarked for later review
        </p>
      </motion.div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {[1,2,3].map((i) => <div key={i} className="glass-card skeleton" style={{ height: 220 }} />)}
        </div>
      ) : bookmarks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🔖</div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '1.05rem', fontWeight: 500, marginBottom: 8 }}>
            No bookmarks yet
          </p>
          <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.875rem', marginBottom: 28 }}>
            Browse jobs and click the bookmark icon to save them here.
          </p>
          <Link to="/jobs" className="btn-primary">Browse Jobs →</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {bookmarks.map((job) => (
            <JobCard key={job.id} job={job} isBookmarked={true} onBookmarkChange={load} />
          ))}
        </div>
      )}
    </div>
  );
};

export default BookmarksPage;
