/**
 * HomePage.jsx — Hero section with typewriter animation + stats
 *
 * Typewriter cycle:
 *   "Find Your Dream Job..." → pause → delete → next phrase
 *
 * Sections:
 *   1. Hero (typewriter + CTAs)
 *   2. Live stats ticker
 *   3. Feature highlights
 */

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fetchDashboardStats } from '../services/jobsService';

// ── Typewriter config ─────────────────────────────────────────────────
const PHRASES = [
  'Find Your Dream Job...',
  'Discover Internships...',
  'Get Hired Faster...',
  'Track Opportunities Automatically...',
];
const TYPE_SPEED   = 65;   // ms per character typed
const DELETE_SPEED = 35;   // ms per character deleted
const PAUSE_AFTER  = 1800; // ms to pause at end of phrase
const PAUSE_BEFORE = 400;  // ms before typing next phrase

// ── Typewriter Hook ───────────────────────────────────────────────────
function useTypewriter(phrases) {
  const [displayed, setDisplayed] = useState('');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [phase, setPhase] = useState('typing'); // 'typing' | 'pausing' | 'deleting' | 'waiting'
  const timeout = useRef(null);

  useEffect(() => {
    const phrase = phrases[phraseIdx];

    const tick = () => {
      if (phase === 'typing') {
        if (displayed.length < phrase.length) {
          setDisplayed(phrase.slice(0, displayed.length + 1));
          timeout.current = setTimeout(tick, TYPE_SPEED);
        } else {
          setPhase('pausing');
          timeout.current = setTimeout(() => setPhase('deleting'), PAUSE_AFTER);
        }
      } else if (phase === 'deleting') {
        if (displayed.length > 0) {
          setDisplayed((d) => d.slice(0, -1));
          timeout.current = setTimeout(tick, DELETE_SPEED);
        } else {
          setPhase('waiting');
          timeout.current = setTimeout(() => {
            setPhraseIdx((i) => (i + 1) % phrases.length);
            setPhase('typing');
          }, PAUSE_BEFORE);
        }
      }
    };

    timeout.current = setTimeout(tick, 80);
    return () => clearTimeout(timeout.current);
  }, [displayed, phase, phraseIdx, phrases]);

  return displayed;
}

// ── Feature cards data ────────────────────────────────────────────────
const FEATURES = [
  { icon: '🤖', title: 'Auto Scraping', desc: 'Jobs scraped every 24h from Rozee.pk, Indeed, and more.' },
  { icon: '🔍', title: 'Smart Filters', desc: 'Filter by skill, location, type. Real-time search.' },
  { icon: '🔔', title: 'Job Alerts', desc: 'Get notified instantly when new matching jobs appear.' },
  { icon: '🔖', title: 'Bookmark Jobs', desc: 'Save interesting jobs and revisit them anytime.' },
  { icon: '📊', title: 'Analytics', desc: 'Track trends, see which skills are in demand.' },
  { icon: '🔒', title: 'Secure Platform', desc: 'JWT auth, rate limiting, XSS/SQL injection protection.' },
];

// ── Main Component ─────────────────────────────────────────────────────
const HomePage = () => {
  const typewritten = useTypewriter(PHRASES);
  const [stats, setStats] = useState({ totalJobs: 0, jobsToday: 0 });

  useEffect(() => {
    fetchDashboardStats()
      .then((res) => setStats(res.data || {}))
      .catch(() => {}); // graceful — stats are cosmetic
  }, []);

  return (
    <div style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>

      {/* ── Background Glow Orbs ───────────────────────────── */}
      <div className="glow-orb" style={{ width: 600, height: 600, background: '#6366f1', top: -200, left: -200 }} />
      <div className="glow-orb" style={{ width: 400, height: 400, background: '#a855f7', top: 100, right: -150 }} />
      <div className="glow-orb" style={{ width: 300, height: 300, background: '#3b82f6', bottom: 100, left: '40%' }} />

      {/* ── Hero Section ──────────────────────────────────── */}
      <section style={{ maxWidth: 900, margin: '0 auto', padding: '100px 24px 60px', textAlign: 'center', position: 'relative' }}>

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 999, marginBottom: 32, fontSize: '0.82rem', color: '#a5b4fc' }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'inline-block', boxShadow: '0 0 8px #22c55e' }} />
          🤖 Auto-scraping {stats.totalJobs?.toLocaleString() || '...'} jobs for you
        </motion.div>

        {/* Main headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          style={{ fontFamily: 'Poppins, sans-serif', fontSize: 'clamp(2rem, 5vw, 3.6rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: 24 }}
        >
          <span style={{ color: 'var(--color-text)' }}>Your AI-Powered </span>
          <span className="gradient-text">Job Search</span>
          <span style={{ color: 'var(--color-text)' }}> Robot</span>
        </motion.h1>

        {/* Typewriter */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          style={{ fontSize: 'clamp(1.2rem, 3vw, 1.8rem)', fontWeight: 500, color: 'var(--color-text-muted)', marginBottom: 40, minHeight: '2.5em' }}
        >
          {typewritten}
          <span className="typewriter-cursor" />
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}
        >
          <Link to="/jobs" className="btn-primary" style={{ fontSize: '1rem', padding: '14px 32px' }}>
            🚀 Browse All Jobs
          </Link>
          <Link to="/register" className="btn-ghost" style={{ fontSize: '1rem', padding: '14px 32px' }}>
            Get Started Free →
          </Link>
        </motion.div>
      </section>

      {/* ── Stats Bar ─────────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        style={{ maxWidth: 800, margin: '0 auto 80px', padding: '0 24px' }}
      >
        <div className="glass-card" style={{ padding: '28px 40px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, textAlign: 'center' }}>
          {[
            { value: stats.totalJobs?.toLocaleString() || '—', label: 'Jobs Available' },
            { value: stats.jobsToday?.toLocaleString() || '—', label: 'Added Today' },
            { value: '24h',                                       label: 'Auto-Scrape Cycle' },
          ].map((stat) => (
            <div key={stat.label}>
              <p style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 800, fontFamily: 'Poppins' }} className="gradient-text stat-number">
                {stat.value}
              </p>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 4 }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* ── Feature Cards ─────────────────────────────────── */}
      <section style={{ maxWidth: 1100, margin: '0 auto 100px', padding: '0 24px' }}>
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ textAlign: 'center', fontFamily: 'Poppins', fontWeight: 700, fontSize: 'clamp(1.4rem, 3vw, 2rem)', marginBottom: 48 }}
        >
          Everything You Need to <span className="gradient-text">Land a Job</span>
        </motion.h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          {FEATURES.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
              className="glass-card"
              style={{ padding: 28 }}
            >
              <div style={{ fontSize: '2rem', marginBottom: 14 }}>{feat.icon}</div>
              <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 8 }}>{feat.title}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', lineHeight: 1.7 }}>{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ────────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        style={{ maxWidth: 800, margin: '0 auto 100px', padding: '0 24px', textAlign: 'center' }}
      >
        <div className="glass-card" style={{ padding: '52px 40px', background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(168,85,247,0.1) 100%)', border: '1px solid rgba(99,102,241,0.25)' }}>
          <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 'clamp(1.3rem, 3vw, 1.8rem)', marginBottom: 16 }}>
            Ready to Find Your Next Opportunity?
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: 28, fontSize: '0.95rem' }}>
            Create a free account and let Bilal Bot do the job searching for you.
          </p>
          <Link to="/register" className="btn-primary" style={{ fontSize: '1rem', padding: '14px 36px' }}>
            🚀 Start for Free
          </Link>
        </div>
      </motion.section>
    </div>
  );
};

export default HomePage;
