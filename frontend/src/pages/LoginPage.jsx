/**
 * LoginPage.jsx — Secure login with form validation
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { login } from '../services/authService';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const navigate = useNavigate();
  const [form,    setForm]    = useState({ email: '', password: '' });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((err) => ({ ...err, [e.target.name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.email)    e.email    = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await login({ email: form.email, password: form.password });
      toast.success('Welcome back! 🎉');
      navigate('/jobs');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Login failed. Please try again.';
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors) {
        const mapped = {};
        apiErrors.forEach(({ field, message }) => { mapped[field] = message; });
        setErrors(mapped);
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative', overflow: 'hidden' }}>

      {/* Background orbs */}
      <div className="glow-orb" style={{ width: 400, height: 400, background: '#6366f1', top: -100, left: -100 }} />
      <div className="glow-orb" style={{ width: 300, height: 300, background: '#a855f7', bottom: -50, right: -80 }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="glass-card"
        style={{ width: '100%', maxWidth: 420, padding: 40, position: 'relative' }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', margin: '0 auto 14px' }}>
            🤖
          </div>
          <h1 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: '1.5rem', marginBottom: 6 }}>
            Welcome Back
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Login to your Bilal Bot account
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Email */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 500, display: 'block', marginBottom: 6, color: 'var(--color-text-muted)' }}>
              Email Address
            </label>
            <input
              type="email"
              name="email"
              className="input-field"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              style={{ borderColor: errors.email ? '#f87171' : undefined }}
              autoComplete="email"
            />
            {errors.email && <p style={{ color: '#f87171', fontSize: '0.75rem', marginTop: 4 }}>{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 500, display: 'block', marginBottom: 6, color: 'var(--color-text-muted)' }}>
              Password
            </label>
            <input
              type="password"
              name="password"
              className="input-field"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              style={{ borderColor: errors.password ? '#f87171' : undefined }}
              autoComplete="current-password"
            />
            {errors.password && <p style={{ color: '#f87171', fontSize: '0.75rem', marginTop: 4 }}>{errors.password}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center', marginTop: 4, padding: '13px', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Logging in...' : '🔐 Login'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: '#a5b4fc', fontWeight: 500 }}>Sign up free</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default LoginPage;
