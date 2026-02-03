'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function Documents() {
  const [user, setUser] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState(null);

  useEffect(() => {
    async function initialize() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        window.location.href = '/';
        return;
      }

      setUser(session.user);

      const { data } = await supabase
        .from('synthesis_documents')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (data) {
        setDocuments(data);
      }

      setLoading(false);
    }

    initialize();
  }, []);

  const toggleShare = async (doc) => {
    const { error } = await supabase
      .from('synthesis_documents')
      .update({ is_shared: !doc.is_shared })
      .eq('id', doc.id);

    if (!error) {
      setDocuments(documents.map(d =>
        d.id === doc.id ? { ...d, is_shared: !d.is_shared } : d
      ));
    }
  };

  const deleteDoc = async (doc) => {
    if (!confirm('Delete this document?')) return;

    const { error } = await supabase
      .from('synthesis_documents')
      .delete()
      .eq('id', doc.id);

    if (!error) {
      setDocuments(documents.filter(d => d.id !== doc.id));
      if (selectedDoc?.id === doc.id) setSelectedDoc(null);
    }
  };

  const copyLink = (doc) => {
    const link = `${window.location.origin}/shared/${doc.share_token}`;
    navigator.clipboard.writeText(link);
    alert('Link copied!');
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading documents...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <h1 style={styles.title}>F*CK YES</h1>
          <span style={styles.subtitle}>My Documents</span>
        </div>
        <a href="/" style={styles.backLink}>← Back to Chat</a>
      </div>

      <div style={styles.content}>
        {documents.length === 0 ? (
          <div style={styles.emptyState}>
            <p>No synthesis documents yet.</p>
            <p style={styles.hint}>Generate one from your attorney conversation using the "Generate Synthesis" button.</p>
          </div>
        ) : (
          <div style={styles.layout}>
            <div style={styles.docList}>
              {documents.map(doc => (
                <div
                  key={doc.id}
                  style={{
                    ...styles.docItem,
                    ...(selectedDoc?.id === doc.id ? styles.docItemSelected : {}),
                  }}
                  onClick={() => setSelectedDoc(doc)}
                >
                  <div style={styles.docDate}>
                    {new Date(doc.created_at).toLocaleDateString()} {new Date(doc.created_at).toLocaleTimeString()}
                  </div>
                  <div style={styles.docPreview}>
                    {doc.content.substring(0, 100)}...
                  </div>
                  <div style={styles.docActions}>
                    <span style={{
                      ...styles.badge,
                      backgroundColor: doc.is_shared ? '#1e3a1e' : '#3a1e1e',
                      color: doc.is_shared ? '#4caf50' : '#888',
                    }}>
                      {doc.is_shared ? 'Shared' : 'Private'}
                    </span>
                    {doc.is_shared && (
                      <button onClick={(e) => { e.stopPropagation(); copyLink(doc); }} style={styles.smallButton}>
                        Copy Link
                      </button>
                    )}
                    <button onClick={(e) => { e.stopPropagation(); toggleShare(doc); }} style={styles.smallButton}>
                      {doc.is_shared ? 'Make Private' : 'Share'}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); deleteDoc(doc); }} style={styles.deleteButton}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {selectedDoc && (
              <div style={styles.docViewer}>
                <pre style={styles.docContent}>{selectedDoc.content}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    backgroundColor: '#1a1a1a',
    color: '#e0e0e0',
    fontFamily: "'Libre Baskerville', Georgia, serif",
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    borderBottom: '1px solid #333',
    backgroundColor: '#111',
  },
  titleSection: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '16px',
  },
  title: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '700',
    color: '#c9a227',
    letterSpacing: '2px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#888',
    fontStyle: 'italic',
  },
  backLink: {
    color: '#c9a227',
    textDecoration: 'none',
    fontSize: '14px',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    color: '#888',
    fontStyle: 'italic',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    color: '#888',
    textAlign: 'center',
    padding: '24px',
  },
  hint: {
    fontSize: '14px',
    color: '#666',
    fontStyle: 'italic',
  },
  layout: {
    display: 'flex',
    height: '100%',
  },
  docList: {
    width: '350px',
    borderRight: '1px solid #333',
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  docItem: {
    padding: '16px',
    backgroundColor: '#222',
    borderRadius: '6px',
    border: '1px solid #333',
    cursor: 'pointer',
  },
  docItemSelected: {
    border: '1px solid #c9a227',
  },
  docDate: {
    fontSize: '12px',
    color: '#888',
    marginBottom: '8px',
  },
  docPreview: {
    fontSize: '13px',
    color: '#aaa',
    lineHeight: '1.5',
    marginBottom: '12px',
  },
  docActions: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  badge: {
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '11px',
    fontWeight: '600',
  },
  smallButton: {
    padding: '4px 10px',
    backgroundColor: 'transparent',
    border: '1px solid #444',
    color: '#888',
    borderRadius: '3px',
    cursor: 'pointer',
    fontSize: '11px',
    fontFamily: 'inherit',
  },
  deleteButton: {
    padding: '4px 10px',
    backgroundColor: 'transparent',
    border: '1px solid #663333',
    color: '#cc6666',
    borderRadius: '3px',
    cursor: 'pointer',
    fontSize: '11px',
    fontFamily: 'inherit',
  },
  docViewer: {
    flex: 1,
    overflowY: 'auto',
    padding: '32px',
  },
  docContent: {
    whiteSpace: 'pre-wrap',
    fontFamily: "'Libre Baskerville', Georgia, serif",
    fontSize: '14px',
    lineHeight: '1.8',
    color: '#ccc',
    margin: 0,
  },
};
