'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

export default function SharedDocument() {
  const params = useParams();
  const [document, setDocument] = useState(null);
  const [authorName, setAuthorName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadDocument() {
      const { data, error: fetchError } = await supabase
        .from('synthesis_documents')
        .select('content, created_at, user_id')
        .eq('share_token', params.token)
        .eq('is_shared', true)
        .single();

      if (fetchError || !data) {
        setError('Document not found or is no longer shared.');
        setLoading(false);
        return;
      }

      setDocument(data);

      // Get author name
      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', data.user_id)
        .single();

      if (profile) {
        setAuthorName(profile.display_name);
      }

      setLoading(false);
    }

    loadDocument();
  }, [params.token]);

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading document...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>
          <h1 style={styles.title}>F*CK YES</h1>
          <p style={styles.error}>{error}</p>
          <a href="/" style={styles.homeLink}>Go to F*CK YES</a>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.documentBox}>
        <div style={styles.header}>
          <h1 style={styles.title}>F*CK YES</h1>
          <p style={styles.subtitle}>Synthesis Input Document</p>
          <div style={styles.meta}>
            <span>From: {authorName}</span>
            <span>Created: {new Date(document.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <div style={styles.content}>
          <pre style={styles.documentText}>{document.content}</pre>
        </div>
        <div style={styles.footer}>
          <a href="/" style={styles.ctaButton}>Create Your Own F*CK YES Document</a>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    minHeight: '100vh',
    backgroundColor: '#1a1a1a',
    padding: '40px 24px',
    fontFamily: "'Libre Baskerville', Georgia, serif",
  },
  loading: {
    color: '#888',
    fontStyle: 'italic',
    marginTop: '40vh',
  },
  errorBox: {
    textAlign: 'center',
    marginTop: '30vh',
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: '28px',
    fontWeight: '700',
    color: '#c9a227',
    letterSpacing: '2px',
    textAlign: 'center',
  },
  subtitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    color: '#888',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  error: {
    color: '#e74c3c',
    fontSize: '16px',
    margin: '24px 0',
  },
  homeLink: {
    color: '#c9a227',
    textDecoration: 'none',
    fontSize: '16px',
  },
  documentBox: {
    maxWidth: '700px',
    width: '100%',
    backgroundColor: '#222',
    borderRadius: '8px',
    border: '1px solid #333',
    overflow: 'hidden',
  },
  header: {
    padding: '32px 32px 24px',
    borderBottom: '1px solid #333',
  },
  meta: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
    color: '#666',
  },
  content: {
    padding: '32px',
  },
  documentText: {
    whiteSpace: 'pre-wrap',
    fontFamily: "'Libre Baskerville', Georgia, serif",
    fontSize: '14px',
    lineHeight: '1.8',
    color: '#ccc',
    margin: 0,
  },
  footer: {
    padding: '24px 32px',
    borderTop: '1px solid #333',
    textAlign: 'center',
  },
  ctaButton: {
    display: 'inline-block',
    padding: '12px 32px',
    backgroundColor: '#c9a227',
    color: '#111',
    textDecoration: 'none',
    borderRadius: '4px',
    fontSize: '14px',
    fontWeight: '600',
    fontFamily: 'inherit',
    letterSpacing: '0.5px',
  },
};
