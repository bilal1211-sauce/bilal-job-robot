/**
 * Navbar.jsx — Top navigation bar
 * - Logo + nav links
 * - Dark mode toggle
 * - Auth state (login/register or user menu)
 * - Notification bell
 */

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '../../store/useAppStore';
import { logout } from '../../services/authService';
import toast from 'react-hot-toast';

const Navbar = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { user, isAuthenticated, darkMode, toggleDarkMode, unreadCount } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const navLinks = [
    { to: '/',          label: 'Home' },
    { to: '/jobs',      label: 'Jobs' },
    { to: '/dashboard', label: 'Dashboard' },
  ];

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      style={{
        position:        'sticky',
        top:             0,
        zIndex:          50,
        background:      'rgba(10,10,15,0.75)',
        backdropFilter:  'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom:    '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
            🤖
          </div>
          <span style={{ fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-text)' }}>
            Bilal<span className="gradient-text">Bot</span>
          </span>
        </Link>

        {/* Nav Links — desktop */}
        <div style={{ display: 'flex', gap: 6 }} className="nav-links">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  padding:        '7px 16px',
                  borderRadius:   8,
                  textDecoration: 'none',
                  fontSize:       '0.875rem',
                  fontWeight:     active ? 600 : 400,
                  color:          active ? 'white' : 'var(--color-text-muted)',
                  background:     active ? 'rgba(99,102,241,0.2)' : 'transparent',
                  transition:     'all 0.2s',
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right side actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>

          {/* Dark mode toggle */}
          <button
            onClick={toggleDarkMode}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 10, width: 38, height: 38, cursor: 'pointer', fontSize: '1.1rem', transition: 'all 0.2s', color: 'var(--color-text)' }}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          {isAuthenticated() ? (
            <>
              {/* Notification bell */}
              <Link to="/dashboard" style={{ position: 'relative', textDecoration: 'none' }}>
                <button style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 10, width: 38, height: 38, cursor: 'pointer', fontSize: '1.1rem', color: 'var(--color-text)' }}>
                  🔔
                  {unreadCount > 0 && (
                    <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  )}
                </button>
              </Link>

              {/* User menu */}
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  style={{ background: 'linear-gradient(135deg,#6366f1,#a855f7)', border: 'none', borderRadius: 10, padding: '7px 14px', cursor: 'pointer', color: 'white', fontWeight: 600, fontSize: '0.85rem' }}
                >
                  {user?.name?.split(' ')[0] || 'Me'} ▾
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      style={{ position: 'absolute', right: 0, top: '48px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '8px', minWidth: 160, boxShadow: 'var(--shadow-card)', zIndex: 100 }}
                    >
                      <Link to="/bookmarks" onClick={() => setMenuOpen(false)} style={{ display: 'block', padding: '9px 14px', borderRadius: 8, color: 'var(--color-text)', textDecoration: 'none', fontSize: '0.875rem' }}>
                        🔖 Bookmarks
                      </Link>
                      <button onClick={handleLogout} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '9px 14px', borderRadius: 8, color: '#f87171', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}>
                        🚪 Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost" style={{ padding: '8px 18px' }}>Login</Link>
              <Link to="/register" className="btn-primary" style={{ padding: '8px 18px' }}>Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </motion.nav>
  );
};

export default Navbar;
