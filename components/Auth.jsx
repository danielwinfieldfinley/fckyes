'use client';

import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName,
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
        } else if (data?.user?.identities?.length === 0) {
          setError('An account with this email already exists.');
        } else {
          setCheckEmail(true);
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) {
          setError(signInError.message);
        } else if (data.user) {
          onAuth(data.user);
        }
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    }

    setLoading(false);
  };

  if (checkEmail) {
    return (
      <div style={styles.container}>
        <div style={styles.box}>
          <h2 style={styles.title}>F*CK YES</h2>
          <p style={styles.checkEmail}>
            Check your email for a confirmation link. Once confirmed, come back and log in.
          </p>
          <button
            onClick={() => { setCheckEmail(false); setMode('login'); }}
            style={styles.switchButton}
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.box}>
        <h2 style={styles.title}>F*CK YES</h2>
        <p style={styles.subtitle}>Your Personal Relationship Attorney</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === 'signup' && (
            <div style={styles.field}>
              <label style={styles.label}>Your Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="What should your attorney call you?"
                style={styles.input}
                required
              />
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              style={styles.input}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              style={styles.input}
              required
              minLength={6}
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button
            type="submit"
            style={{
              ...styles.submitButton,
              opacity: loading ? 0.5 : 1,
            }}
            disabled={loading}
          >
            {loading ? 'Working...' : mode === 'login' ? 'Log In' : 'Sign Up'}
          </button>
        </form>

        <button
          onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}
          style={styles.switchButton}
        >
          {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    backgroundColor: '#1a1a1a',
    padding: '24px',
    fontFamily: "'Libre Baskerville', Georgia, serif",
  },
  box: {
    maxWidth: '420px',
    width: '100%',
    padding: '40px',
    backgroundColor: '#222',
    borderRadius: '8px',
    border: '1px solid #333',
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: '28px',
    fontWeight: '700',
    color: '#c9a227',
    textAlign: 'center',
    letterSpacing: '2px',
  },
  subtitle: {
    margin: '0 0 32px 0',
    fontSize: '14px',
    color: '#888',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    color: '#888',
  },
  input: {
    padding: '12px 16px',
    backgroundColor: '#1a1a1a',
    border: '1px solid #444',
    borderRadius: '4px',
    color: '#e0e0e0',
    fontSize: '16px',
    fontFamily: 'inherit',
  },
  error: {
    color: '#e74c3c',
    fontSize: '14px',
    margin: 0,
  },
  submitButton: {
    padding: '14px 24px',
    backgroundColor: '#c9a227',
    border: 'none',
    borderRadius: '4px',
    color: '#111',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
    letterSpacing: '1px',
    marginTop: '8px',
  },
  switchButton: {
    background: 'none',
    border: 'none',
    color: '#c9a227',
    fontSize: '14px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    marginTop: '24px',
    display: 'block',
    width: '100%',
    textAlign: 'center',
  },
  checkEmail: {
    color: '#bbb',
    fontSize: '16px',
    lineHeight: '1.7',
    textAlign: 'center',
    margin: '24px 0',
  },
};
