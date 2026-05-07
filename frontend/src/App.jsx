/**
 * App.jsx — Root application with routing and page transitions
 */

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';

import Navbar          from './components/layout/Navbar';
import HomePage        from './pages/HomePage';
import JobsPage        from './pages/JobsPage';
import DashboardPage   from './pages/DashboardPage';
import LoginPage       from './pages/LoginPage';
import RegisterPage    from './pages/RegisterPage';
import BookmarksPage   from './pages/BookmarksPage';

import useAppStore from './store/useAppStore';

// ── Page Transition Wrapper ───────────────────────────────────────────
const PageWrapper = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.3, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);

// ── Protected Route ───────────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAppStore();
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return children;
};

// ── App ────────────────────────────────────────────────────────────────
function App() {
  const { darkMode } = useAppStore();

  // Apply dark/light class on initial render
  useEffect(() => {
    document.documentElement.classList.toggle('light', !darkMode);
  }, [darkMode]);

  return (
    <BrowserRouter>
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--color-bg)',
            color: 'var(--color-text)',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            fontFamily: 'Inter, sans-serif',
            fontSize: '0.875rem',
          },
        }}
      />

      <Navbar />

      <main>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/"          element={<PageWrapper><HomePage /></PageWrapper>} />
            <Route path="/jobs"      element={<PageWrapper><JobsPage /></PageWrapper>} />
            <Route path="/dashboard" element={<PageWrapper><DashboardPage /></PageWrapper>} />
            <Route path="/login"     element={<PageWrapper><LoginPage /></PageWrapper>} />
            <Route path="/register"  element={<PageWrapper><RegisterPage /></PageWrapper>} />
            <Route path="/bookmarks" element={
              <ProtectedRoute>
                <PageWrapper><BookmarksPage /></PageWrapper>
              </ProtectedRoute>
            } />
            {/* Catch-all → home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--color-text-subtle)', fontSize: '0.8rem', borderTop: '1px solid var(--color-border)' }}>
        <p>🤖 Bilal Job Searching Robot — Auto-scraping jobs 24/7 for you</p>
        <p style={{ marginTop: 6 }}>Built with React · Node.js · MySQL · Python Scraper</p>
      </footer>
    </BrowserRouter>
  );
}

export default App;
