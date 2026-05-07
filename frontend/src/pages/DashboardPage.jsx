/**
 * DashboardPage.jsx — Analytics dashboard with charts
 *
 * Shows: total jobs, today's count, weekly trend (line chart),
 *        jobs by type (bar chart), recent scrape logs,
 *        and user notifications.
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { fetchDashboardStats, fetchNotifications, markNotificationsRead } from '../services/jobsService';
import useAppStore from '../store/useAppStore';

// ── Animated Counter ──────────────────────────────────────────────────
const AnimatedNumber = ({ target }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!target) return;
    let start  = 0;
    const step = Math.ceil(target / 40);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 30);
    return () => clearInterval(timer);
  }, [target]);
  return <span>{count.toLocaleString()}</span>;
};

// ── Custom Tooltip for charts ─────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card" style={{ padding: '10px 16px', fontSize: '0.82rem' }}>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 4 }}>{label}</p>
      <p style={{ color: '#a5b4fc', fontWeight: 600 }}>{payload[0].value} jobs</p>
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────
const DashboardPage = () => {
  const { isAuthenticated, setUnreadCount } = useAppStore();
  const [stats, setStats]   = useState(null);
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsRes, notifsRes] = await Promise.allSettled([
          fetchDashboardStats(),
          isAuthenticated() ? fetchNotifications() : Promise.resolve(null),
        ]);

        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
        if (notifsRes.status === 'fulfilled' && notifsRes.value) {
          const nd = notifsRes.value.data;
          setNotifs(nd.notifications || []);
          setUnreadCount(nd.unreadCount || 0);
        }
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [isAuthenticated, setUnreadCount]);

  const handleMarkRead = async () => {
    await markNotificationsRead();
    setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  // Format weekly data for chart
  const weeklyData = (stats?.weeklyTrend || []).map((r) => ({
    date:  new Date(r.date).toLocaleDateString('en-US', { weekday: 'short' }),
    count: r.count,
  }));

  const byTypeData = (stats?.byType || []).map((r) => ({
    type:  r.job_type,
    count: r.count,
  }));

  if (loading) {
    return (
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '60px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 24 }}>
          {[1,2,3].map((i) => <div key={i} className="glass-card skeleton" style={{ height: 100 }} />)}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px' }}>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 36 }}>
        <h1 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 'clamp(1.5rem, 3vw, 2rem)', marginBottom: 6 }}>
          📊 <span className="gradient-text">Dashboard</span>
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>Live platform analytics and your notifications</p>
      </motion.div>

      {/* Stat Cards */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 32 }}
      >
        {[
          { label: 'Total Jobs',    value: stats?.totalJobs  || 0, icon: '💼', color: '#a5b4fc' },
          { label: 'Added Today',   value: stats?.jobsToday  || 0, icon: '🆕', color: '#86efac' },
          { label: 'Job Sources',   value: stats?.bySource?.length || 0, icon: '🌐', color: '#fcd34d' },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass-card"
            style={{ padding: 24 }}
          >
            <div style={{ fontSize: '2rem', marginBottom: 12 }}>{s.icon}</div>
            <p style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Poppins', color: s.color }} className="stat-number">
              <AnimatedNumber target={s.value} />
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 4 }}>{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, marginBottom: 32 }}>

        {/* Weekly Trend */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="glass-card" style={{ padding: 24 }}>
          <h3 style={{ fontWeight: 600, marginBottom: 20, fontSize: '0.95rem' }}>📈 Weekly Job Trend</h3>
          {weeklyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
              No data yet — run a scrape first
            </div>
          )}
        </motion.div>

        {/* By Job Type */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }} className="glass-card" style={{ padding: 24 }}>
          <h3 style={{ fontWeight: 600, marginBottom: 20, fontSize: '0.95rem' }}>🏷️ Jobs by Type</h3>
          {byTypeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="type" tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }} axisLine={false} />
                <YAxis tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="url(#barGrad)" radius={[6,6,0,0]} />
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
              No data yet
            </div>
          )}
        </motion.div>
      </div>

      {/* Notifications */}
      {isAuthenticated() && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>🔔 Notifications</h3>
            {notifs.some((n) => !n.is_read) && (
              <button onClick={handleMarkRead} style={{ background: 'none', border: 'none', color: '#a5b4fc', cursor: 'pointer', fontSize: '0.8rem' }}>
                Mark all read
              </button>
            )}
          </div>

          {notifs.length === 0 ? (
            <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.875rem', textAlign: 'center', padding: '24px 0' }}>
              No notifications yet. New jobs will appear here.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifs.slice(0, 10).map((n) => (
                <div key={n.id} style={{ padding: '12px 16px', borderRadius: 10, background: n.is_read ? 'transparent' : 'rgba(99,102,241,0.07)', border: `1px solid ${n.is_read ? 'var(--color-border)' : 'rgba(99,102,241,0.2)'}`, display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span style={{ fontSize: '1.2rem' }}>💡</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text)' }}>{n.message}</p>
                    {n.job_title && <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 2 }}>{n.job_title} @ {n.company}</p>}
                  </div>
                  {!n.is_read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }} />}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default DashboardPage;
