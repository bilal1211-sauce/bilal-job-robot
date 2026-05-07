/**
 * JobCard.jsx — Animated job listing card
 * Displays: title, company, location, type badge, skills, source
 * Interactions: hover glow, bookmark toggle
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { addBookmark, removeBookmark } from '../../services/jobsService';
import useAppStore from '../../store/useAppStore';
import toast from 'react-hot-toast';

// Map job type → badge class
const TYPE_BADGE = {
  'internship': 'badge-internship',
  'remote':     'badge-remote',
  'full-time':  'badge-full-time',
  'part-time':  'badge-part-time',
  'contract':   'badge-contract',
};

const JobCard = ({ job, isBookmarked: initialBookmarked = false, onBookmarkChange }) => {
  const { isAuthenticated } = useAppStore();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [loading, setLoading] = useState(false);

  const skills = Array.isArray(job.skills) ? job.skills : [];

  const handleBookmark = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated()) {
      toast.error('Please login to bookmark jobs.');
      return;
    }

    setLoading(true);
    try {
      if (bookmarked) {
        await removeBookmark(job.id);
        setBookmarked(false);
        toast.success('Bookmark removed');
      } else {
        await addBookmark(job.id);
        setBookmarked(true);
        toast.success('Job bookmarked!');
      }
      onBookmarkChange?.();
    } catch {
      toast.error('Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // Format scraped date
  const timeAgo = (dateStr) => {
    if (!dateStr) return 'Recently';
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7)  return `${days}d ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    return `${Math.floor(days / 30)}mo ago`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="glass-card"
      style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, position: 'relative' }}
    >
      {/* Header: company + bookmark */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {/* Company logo placeholder */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: `hsl(${(job.company?.charCodeAt(0) || 50) * 5}, 60%, 25%)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.2rem', fontWeight: 700, color: 'white', flexShrink: 0,
          }}>
            {job.company?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: 2 }}>
              {job.company}
            </p>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)' }}>
              📍 {job.location}
            </span>
          </div>
        </div>

        {/* Bookmark button */}
        <button
          onClick={handleBookmark}
          disabled={loading}
          style={{
            background: bookmarked ? 'rgba(99,102,241,0.2)' : 'transparent',
            border:     `1px solid ${bookmarked ? 'rgba(99,102,241,0.5)' : 'var(--color-border)'}`,
            borderRadius: 8, width: 36, height: 36,
            cursor: 'pointer', fontSize: '1rem',
            transition: 'all 0.2s',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          title={bookmarked ? 'Remove bookmark' : 'Save job'}
        >
          {bookmarked ? '🔖' : '🏷️'}
        </button>
      </div>

      {/* Job Title */}
      <Link
        to={`/jobs/${job.id}`}
        style={{ textDecoration: 'none' }}
      >
        <h3 style={{
          fontSize: '1.05rem', fontWeight: 600,
          color: 'var(--color-text)', lineHeight: 1.4,
          transition: 'color 0.2s',
        }}
          onMouseEnter={(e) => e.target.style.color = '#a5b4fc'}
          onMouseLeave={(e) => e.target.style.color = 'var(--color-text)'}
        >
          {job.title}
        </h3>
      </Link>

      {/* Job Type Badge */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span className={`skill-badge ${TYPE_BADGE[job.job_type] || ''}`} style={{ borderRadius: 6, padding: '4px 10px' }}>
          {job.job_type}
        </span>
        {job.salary_range && (
          <span className="skill-badge" style={{ color: '#86efac', borderColor: 'rgba(134,239,172,0.3)' }}>
            💰 {job.salary_range}
          </span>
        )}
      </div>

      {/* Skills */}
      {skills.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {skills.slice(0, 5).map((skill) => (
            <span key={skill} className="skill-badge">{skill}</span>
          ))}
          {skills.length > 5 && (
            <span className="skill-badge" style={{ color: 'var(--color-text-subtle)' }}>
              +{skills.length - 5}
            </span>
          )}
        </div>
      )}

      {/* Footer: source + time */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
        <span style={{ fontSize: '0.72rem', color: 'var(--color-text-subtle)', background: 'var(--color-bg-card)', padding: '3px 10px', borderRadius: 6, border: '1px solid var(--color-border)' }}>
          🌐 {job.source}
        </span>
        <span style={{ fontSize: '0.72rem', color: 'var(--color-text-subtle)' }}>
          {timeAgo(job.scraped_at)}
        </span>
      </div>

      {/* View details link */}
      <Link
        to={`/jobs/${job.id}`}
        className="btn-primary"
        style={{ textAlign: 'center', marginTop: 4, fontSize: '0.85rem', padding: '10px 20px' }}
      >
        View Details →
      </Link>
    </motion.div>
  );
};

export default JobCard;
