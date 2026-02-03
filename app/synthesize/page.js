'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function Synthesize() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shareLinks, setShareLinks] = useState(['', '']);
  const [loadedDocs, setLoadedDocs] = useState([]);
  const [agreement, setAgreement] = useState(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedDocs, setPastedDocs] = useState('');

  useEffect(() => {
    async function initialize() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        window.location.href = '/';
        return;
      }

      setUser(session.user);
      setLoading(false);
    }

    initialize();
  }, []);

  const addLinkField = () => {
    setShareLinks([...shareLinks, '']);
  };

  const updateLink = (index, value) => {
    const updated = [...shareLinks];
    updated[index] = value;
    setShareLinks(updated);
  };

  const loadDocuments = async () => {
    const docs = [];

    for (const link of shareLinks) {
      if (!link.trim()) continue;

      // Extract token from link
      const token = link.split('/shared/').pop()?.trim();
      if (!token) continue;

      const { data, error } = await supabase
        .from('synthesis_documents')
        .select('content, user_id')
        .eq('share_token', token)
        .eq('is_shared', true)
        .single();

      if (data) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('display_name')
          .eq('id', data.user_id)
          .single();

        docs.push({
          content: data.content,
          name: profile?.display_name || 'Unknown',
        });
      }
    }

    setLoadedDocs(docs);
    return docs;
  };

  const synthesize = async () => {
    setIsSynthesizing(true);

    let documentsText;

    if (pasteMode) {
      documentsText = pastedDocs;
    } else {
      const docs = await loadDocuments();

      if (docs.length < 2) {
        alert('Need at least 2 shared documents to synthesize.');
        setIsSynthesizing(false);
        return;
      }

      documentsText = docs.map((d, i) =>
        `--- PARTICIPANT ${i + 1}: ${d.name} ---\n\n${d.content}`
      ).join('\n\n\n');
    }

    try {
      const response = await fetch('/api/synthesis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'synthesize',
          documents: documentsText,
        }),
      });

      const data = await response.json();

      if (data.content && data.content[0]) {
        setAgreement(data.content[0].text);
      } else {
        alert('Failed to generate agreement. Please try again.');
      }
    } catch (error) {
      alert('Connection error. Please try again.');
    }

    setIsSynthesizing(false);
  };

  const exportAgreement = () => {
    if (!agreement) return;
    const blob = new Blob([agreement], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fckyes-agreement-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <h1 style={styles.title}>F*CK YES</h1>
          <span style={styles.subtitle}>Synthesize Agreement</span>
        </div>
        <a href="/" style={styles.backLink}>← Back to Chat</a>
      </div>

      <div style={styles.content}>
        {!agreement ? (
          <div style={styles.inputPanel}>
            <h2 style={styles.sectionTitle}>Create a F*CK YES Agreement</h2>
            <p style={styles.description}>
              Combine synthesis documents from all participants to generate a mutual agreement.
            </p>

            <div style={styles.modeToggle}>
              <button
                onClick={() => setPasteMode(false)}
                style={{
                  ...styles.modeButton,
                  ...(pasteMode ? {} : styles.modeButtonActive),
                }}
              >
                Use Share Links
              </button>
              <button
                onClick={() => setPasteMode(true)}
                style={{
                  ...styles.modeButton,
                  ...(pasteMode ? styles.modeButtonActive : {}),
                }}
              >
                Paste Documents
              </button>
            </div>

            {pasteMode ? (
              <div style={styles.pasteSection}>
                <label style={styles.label}>Paste all synthesis documents below:</label>
                <textarea
                  value={pastedDocs}
                  onChange={(e) => setPastedDocs(e.target.value)}
                  placeholder="Paste synthesis documents from all participants here..."
                  style={styles.pasteArea}
                  rows={15}
                />
              </div>
            ) : (
              <div style={styles.linksSection}>
                <label style={styles.label}>Enter share links for each participant's synthesis document:</label>
                {shareLinks.map((link, index) => (
                  <div key={index} style={styles.linkRow}>
                    <span style={styles.linkLabel}>Participant {index + 1}:</span>
                    <input
                      type="text"
                      value={link}
                      onChange={(e) => updateLink(index, e.target.value)}
                      placeholder="Paste share link here..."
                      style={styles.linkInput}
                    />
                  </div>
                ))}
                <button onClick={addLinkField} style={styles.addButton}>
                  + Add Participant
                </button>
              </div>
            )}

            <button
              onClick={synthesize}
              disabled={isSynthesizing}
              style={{
                ...styles.synthesizeButton,
                opacity: isSynthesizing ? 0.5 : 1,
              }}
            >
              {isSynthesizing ? 'Synthesizing...' : 'Generate F*CK YES Agreement'}
            </button>

            {loadedDocs.length > 0 && (
              <div style={styles.loadedInfo}>
                Loaded documents from: {loadedDocs.map(d => d.name).join(', ')}
              </div>
            )}
          </div>
        ) : (
          <div style={styles.agreementPanel}>
            <div style={styles.agreementHeader}>
              <h2 style={styles.agreementTitle}>F*CK YES Agreement</h2>
              <div style={styles.agreementActions}>
                <button onClick={exportAgreement} style={styles.exportButton}>
                  Export
                </button>
                <button onClick={() => setAgreement(null)} style={styles.backButton}>
                  ← Back
                </button>
              </div>
            </div>
            <div style={styles.agreementContent}>
              <pre style={styles.agreementText}>{agreement}</pre>
            </div>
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
    overflowY: 'auto',
    display: 'flex',
    justifyContent: 'center',
    padding: '40px 24px',
  },
  inputPanel: {
    maxWidth: '600px',
    width: '100%',
  },
  sectionTitle: {
    margin: '0 0 12px 0',
    fontSize: '22px',
    fontWeight: '400',
    color: '#c9a227',
  },
  description: {
    margin: '0 0 32px 0',
    fontSize: '15px',
    lineHeight: '1.7',
    color: '#888',
  },
  modeToggle: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
  },
  modeButton: {
    padding: '10px 20px',
    backgroundColor: 'transparent',
    border: '1px solid #444',
    color: '#888',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
    fontFamily: 'inherit',
  },
  modeButtonActive: {
    backgroundColor: '#c9a227',
    border: '1px solid #c9a227',
    color: '#111',
    fontWeight: '600',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    color: '#888',
    marginBottom: '16px',
  },
  linksSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '32px',
  },
  linkRow: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  linkLabel: {
    fontSize: '13px',
    color: '#888',
    whiteSpace: 'nowrap',
    minWidth: '100px',
  },
  linkInput: {
    flex: 1,
    padding: '10px 14px',
    backgroundColor: '#222',
    border: '1px solid #444',
    borderRadius: '4px',
    color: '#e0e0e0',
    fontSize: '14px',
    fontFamily: 'inherit',
  },
  addButton: {
    padding: '8px 16px',
    backgroundColor: 'transparent',
    border: '1px dashed #444',
    color: '#888',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
    fontFamily: 'inherit',
    alignSelf: 'flex-start',
  },
  pasteSection: {
    marginBottom: '32px',
  },
  pasteArea: {
    width: '100%',
    padding: '16px',
    backgroundColor: '#222',
    border: '1px solid #444',
    borderRadius: '4px',
    color: '#e0e0e0',
    fontSize: '14px',
    fontFamily: 'inherit',
    lineHeight: '1.6',
    resize: 'vertical',
    boxSizing: 'border-box',
  },
  synthesizeButton: {
    width: '100%',
    padding: '16px 24px',
    backgroundColor: '#c9a227',
    border: 'none',
    borderRadius: '4px',
    color: '#111',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
    letterSpacing: '1px',
  },
  loadedInfo: {
    marginTop: '16px',
    fontSize: '13px',
    color: '#4caf50',
    fontStyle: 'italic',
  },
  agreementPanel: {
    maxWidth: '700px',
    width: '100%',
  },
  agreementHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  agreementTitle: {
    margin: 0,
    fontSize: '22px',
    fontWeight: '400',
    color: '#c9a227',
  },
  agreementActions: {
    display: 'flex',
    gap: '12px',
  },
  exportButton: {
    padding: '8px 20px',
    backgroundColor: '#c9a227',
    border: 'none',
    borderRadius: '4px',
    color: '#111',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  backButton: {
    padding: '8px 20px',
    backgroundColor: 'transparent',
    border: '1px solid #444',
    color: '#888',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
    fontFamily: 'inherit',
  },
  agreementContent: {
    backgroundColor: '#222',
    borderRadius: '8px',
    border: '1px solid #333',
    padding: '32px',
  },
  agreementText: {
    whiteSpace: 'pre-wrap',
    fontFamily: "'Libre Baskerville', Georgia, serif",
    fontSize: '14px',
    lineHeight: '1.8',
    color: '#ccc',
    margin: 0,
  },
};
