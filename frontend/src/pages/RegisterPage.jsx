/**
 * RegisterPage.jsx — User registration with full validation
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { register } from '../services/authService';
import toast from 'react-hot-toast';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [form,    setForm]    = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((err) => ({ ...err, [e.target.name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.name || form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!form.email) e.email = 'Email is required';
    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to Bilal Bot 🎉');
      navigate('/jobs');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Registration failed.';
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

  const fields = [
    { name: 'name',            label: 'Full Name',       type: 'text',     placeholder: 'Bilal Ahmed',      autoComplete: 'name' },
    { name: 'email',           label: 'Email Address',   type: 'email',    placeholder: 'you@example.com',  autoComplete: 'email' },
    { name: 'password',        label: 'Password',        type: 'password', placeholder: '8+ characters',    autoComplete: 'new-password' },
    { name: 'confirmPassword', label: 'Confirm Password',type: 'password', placeholder: 'Same as above',    autoComplete: 'new-password' },
  ];

  return (
    <div style={{ minHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb" style={{ width: 450, height: 450, background: '#a855f7', top: -150, right: -100 }} />
      <div className="glow-orb" style={{ width: 300, height: 300, background: '#6366f1', bottom: -80, left: -60 }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="glass-card"
        style={{ width: '100%', maxWidth: 440, padding: 40, position: 'relative' }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', margin: '0 auto 14px' }}>
            🤖
          </div>
          <h1 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: '1.5rem', marginBottom: 6 }}>
            Create Account
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Join Bilal Bot — free forever
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {fields.map((f) => (
            <div key={f.name}>
              <label style={{ fontSize: '0.82rem', fontWeight: 500, display: 'block', marginBottom: 6, color: 'var(--color-text-muted)' }}>
                {f.label}
              </label>
              <input
                type={f.type}
                name={f.name}
                className="input-field"
                placeholder={f.placeholder}
                value={form[f.name]}
                onChange={handleChange}
                autoComplete={f.autoComplete}
                style={{ borderColor: errors[f.name] ? '#f87171' : undefined }}
              />
              {errors[f.name] && <p style={{ color: '#f87171', fontSize: '0.75rem', marginTop: 4 }}>{errors[f.name]}</p>}
            </div>
          ))}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center', marginTop: 4, padding: '13px', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Creating account...' : '🚀 Create Free Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#a5b4fc', fontWeight: 500 }}>Login here</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default RegisterPage;
