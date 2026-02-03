'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

export default function AttorneyChat({ user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [synthesisDoc, setSynthesisDoc] = useState(null);
  const [showSynthesis, setShowSynthesis] = useState(false);
  const [shareLink, setShareLink] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const messagesEndRef = useRef(null);
  const saveTimerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    async function initialize() {
      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single();

      if (profile) {
        setDisplayName(profile.display_name);
      }

      const { data: conversations } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (conversations && conversations.length > 0) {
        setConversationId(conversations[0].id);
        setMessages(conversations[0].messages || []);
      }

      setIsInitialized(true);
    }

    initialize();
  }, [user.id]);

  useEffect(() => {
    if (!isInitialized || messages.length === 0) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      if (conversationId) {
        await supabase
          .from('conversations')
          .update({
            messages: messages,
            updated_at: new Date().toISOString(),
          })
          .eq('id', conversationId);
      } else {
        const { data } = await supabase
          .from('conversations')
          .insert({
            user_id: user.id,
            messages: messages,
          })
          .select()
          .single();

        if (data) {
          setConversationId(data.id);
        }
      }
    }, 1000);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [messages, isInitialized, conversationId, user.id]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const apiMessages = newMessages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          clientName: displayName,
        }),
      });

      const data = await response.json();

      if (data.content && data.content[0]) {
        setMessages([...newMessages, {
          role: 'assistant',
          content: data.content[0].text
        }]);
      } else if (data.error) {
        setMessages([...newMessages, {
          role: 'assistant',
          content: `Error: ${data.error}.`
        }]);
      }
    } catch (error) {
      setMessages([...newMessages, {
        role: 'assistant',
        content: 'Connection error. Please try again.'
      }]);
    }

    setIsLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewConversation = async () => {
    if (confirm('Start a new conversation? Your current conversation will be saved.')) {
      setMessages([]);
      setConversationId(null);
      setSynthesisDoc(null);
      setShareLink(null);
      setShowSynthesis(false);
      sendInitialMessage();
    }
  };

  const sendInitialMessage = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Hello, I just connected with you as my F*CK YES attorney.' }],
          clientName: displayName,
        }),
      });

      const data = await response.json();

      if (data.content && data.content[0]) {
        setMessages([
          { role: 'user', content: 'Hello, I just connected with you as my F*CK YES attorney.' },
          { role: 'assistant', content: data.content[0].text }
        ]);
      }
    } catch (error) {
      console.error('API Error:', error);
    }
    setIsLoading(false);
  };

  const generateSynthesis = async () => {
    if (messages.length < 4) {
      alert('Have more conversation with your attorney first. They need enough context to generate a useful document.');
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch('/api/synthesis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'generate',
          messages: messages,
          clientName: displayName,
        }),
      });

      const data = await response.json();

      if (data.content && data.content[0]) {
        const content = data.content[0].text;
        setSynthesisDoc(content);
        setShowSynthesis(true);
        setShareLink(null);
      }
    } catch (error) {
      console.error('Synthesis Error:', error);
      alert('Failed to generate synthesis document. Please try again.');
    }

    setIsGenerating(false);
  };

  const saveSynthesis = async () => {
    if (!synthesisDoc) return;

    const token = crypto.randomUUID();

    const { data, error } = await supabase
      .from('synthesis_documents')
      .insert({
        user_id: user.id,
        conversation_id: conversationId,
        content: synthesisDoc,
        is_shared: true,
        share_token: token,
      })
      .select()
      .single();

    if (data) {
      const link = `${window.location.origin}/shared/${token}`;
      setShareLink(link);
    } else {
      alert('Failed to save document. Please try again.');
    }
  };

  const copyShareLink = () => {
    if (shareLink) {
      navigator.clipboard.writeText(shareLink);
      alert('Link copied to clipboard!');
    }
  };

  const exportConversation = () => {
    const text = messages.map(m =>
      `${m.role === 'user' ? displayName : 'Attorney'}: ${m.content}`
    ).join('\n\n---\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fckyes-conversation-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (!isInitialized) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading your attorney...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleSection}>
          <h1 style={styles.title}>F*CK YES</h1>
          <span style={styles.subtitle}>Attorney for {displayName}</span>
        </div>
        <div style={styles.headerControls}>
          {messages.length > 0 && (
            <>
              <button
                onClick={generateSynthesis}
                disabled={isGenerating}
                style={{
                  ...styles.synthesisButton,
                  opacity: isGenerating ? 0.5 : 1,
                }}
              >
                {isGenerating ? 'Generating...' : 'Generate Synthesis'}
              </button>
              <button onClick={exportConversation} style={styles.exportButton}>
                Export
              </button>
              <button onClick={startNewConversation} style={styles.clearButton}>
                New Conversation
              </button>
            </>
          )}
          <a href="/documents" style={styles.docsLink}>My Documents</a>
          <a href="/synthesize" style={styles.docsLink}>Synthesize</a>
          <button onClick={handleLogout} style={styles.clearButton}>
            Log Out
          </button>
        </div>
      </div>

      {/* Synthesis Document Modal */}
      {showSynthesis && synthesisDoc && (
        <div style={styles.modalOverlay} onClick={() => setShowSynthesis(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Your Synthesis Input Document</h2>
              <button onClick={() => setShowSynthesis(false)} style={styles.modalClose}>✕</button>
            </div>
            <div style={styles.modalContent}>
              <pre style={styles.synthesisContent}>{synthesisDoc}</pre>
            </div>
            <div style={styles.modalActions}>
              {!shareLink ? (
                <button onClick={saveSynthesis} style={styles.shareButton}>
                  Save & Create Share Link
                </button>
              ) : (
                <div style={styles.shareLinkContainer}>
                  <input
                    type="text"
                    value={shareLink}
                    readOnly
                    style={styles.shareLinkInput}
                  />
                  <button onClick={copyShareLink} style={styles.copyButton}>
                    Copy
                  </button>
                </div>
              )}
              <button onClick={() => setShowSynthesis(false)} style={styles.clearButton}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {messages.length === 0 ? (
        <div style={styles.welcomeContainer}>
          <div style={styles.welcomeBox}>
            <h2 style={styles.welcomeTitle}>Welcome back, {displayName}</h2>
            <p style={styles.welcomeText}>
              Ready to start a new conversation with your attorney?
            </p>
            <button onClick={sendInitialMessage} style={styles.startButton}>
              Begin Session
            </button>
          </div>
        </div>
      ) : (
        <>
          <div style={styles.messagesContainer}>
            {messages.map((message, index) => (
              <div
                key={index}
                style={{
                  ...styles.message,
                  ...(message.role === 'user' ? styles.userMessage : styles.assistantMessage),
                }}
              >
                <div style={styles.messageRole}>
                  {message.role === 'user' ? displayName : 'Your Attorney'}
                </div>
                <div style={styles.messageContent}>
                  {message.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div style={{ ...styles.message, ...styles.assistantMessage }}>
                <div style={styles.messageRole}>Your Attorney</div>
                <div style={styles.messageContent}>
                  <span style={styles.typing}>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div style={styles.inputContainer}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Talk to your attorney..."
              style={styles.input}
              rows={3}
              disabled={isLoading}
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              style={{
                ...styles.sendButton,
                opacity: isLoading || !input.trim() ? 0.5 : 1,
              }}
            >
              Send
            </button>
          </div>
        </>
      )}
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
    flexWrap: 'wrap',
    gap: '12px',
  },
  titleSection: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '16px',
    flexWrap: 'wrap',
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
  headerControls: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  clearButton: {
    padding: '8px 16px',
    backgroundColor: 'transparent',
    border: '1px solid #444',
    color: '#888',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontFamily: 'inherit',
  },
  exportButton: {
    padding: '8px 16px',
    backgroundColor: 'transparent',
    border: '1px solid #c9a227',
    color: '#c9a227',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontFamily: 'inherit',
  },
  synthesisButton: {
    padding: '8px 16px',
    backgroundColor: '#c9a227',
    border: 'none',
    color: '#111',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: '600',
    fontFamily: 'inherit',
    letterSpacing: '0.5px',
  },
  docsLink: {
    padding: '8px 16px',
    color: '#888',
    fontSize: '12px',
    textDecoration: 'none',
    border: '1px solid #444',
    borderRadius: '4px',
    fontFamily: 'inherit',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    color: '#888',
    fontStyle: 'italic',
  },
  welcomeContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    padding: '24px',
  },
  welcomeBox: {
    maxWidth: '500px',
    padding: '40px',
    backgroundColor: '#222',
    borderRadius: '8px',
    border: '1px solid #333',
    textAlign: 'center',
  },
  welcomeTitle: {
    margin: '0 0 24px 0',
    fontSize: '24px',
    fontWeight: '400',
    color: '#c9a227',
  },
  welcomeText: {
    margin: '0 0 32px 0',
    fontSize: '16px',
    lineHeight: '1.7',
    color: '#bbb',
  },
  startButton: {
    padding: '14px 48px',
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
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  message: {
    maxWidth: '80%',
    padding: '16px 20px',
    borderRadius: '8px',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#2a2a2a',
    borderBottomRightRadius: '2px',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#1e2a1e',
    borderBottomLeftRadius: '2px',
  },
  messageRole: {
    fontSize: '12px',
    color: '#888',
    marginBottom: '8px',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  messageContent: {
    fontSize: '15px',
    lineHeight: '1.7',
    whiteSpace: 'pre-wrap',
  },
  typing: {
    fontStyle: 'italic',
    color: '#888',
  },
  inputContainer: {
    padding: '16px 24px',
    borderTop: '1px solid #333',
    backgroundColor: '#111',
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    padding: '12px 16px',
    backgroundColor: '#1a1a1a',
    border: '1px solid #333',
    borderRadius: '4px',
    color: '#e0e0e0',
    fontSize: '15px',
    fontFamily: 'inherit',
    resize: 'none',
    lineHeight: '1.5',
  },
  sendButton: {
    padding: '12px 24px',
    backgroundColor: '#c9a227',
    border: 'none',
    borderRadius: '4px',
    color: '#111',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
    letterSpacing: '1px',
  },
  // Modal styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '24px',
  },
  modal: {
    backgroundColor: '#222',
    borderRadius: '8px',
    border: '1px solid #444',
    maxWidth: '700px',
    width: '100%',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 24px',
    borderBottom: '1px solid #333',
  },
  modalTitle: {
    margin: 0,
    fontSize: '18px',
    color: '#c9a227',
    fontWeight: '400',
  },
  modalClose: {
    background: 'none',
    border: 'none',
    color: '#888',
    fontSize: '20px',
    cursor: 'pointer',
  },
  modalContent: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px',
  },
  synthesisContent: {
    whiteSpace: 'pre-wrap',
    fontFamily: "'Libre Baskerville', Georgia, serif",
    fontSize: '14px',
    lineHeight: '1.8',
    color: '#ccc',
    margin: 0,
  },
  modalActions: {
    padding: '16px 24px',
    borderTop: '1px solid #333',
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  shareButton: {
    padding: '10px 20px',
    backgroundColor: '#c9a227',
    border: 'none',
    borderRadius: '4px',
    color: '#111',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  shareLinkContainer: {
    display: 'flex',
    gap: '8px',
    flex: 1,
  },
  shareLinkInput: {
    flex: 1,
    padding: '8px 12px',
    backgroundColor: '#1a1a1a',
    border: '1px solid #444',
    borderRadius: '4px',
    color: '#c9a227',
    fontSize: '13px',
    fontFamily: 'monospace',
  },
  copyButton: {
    padding: '8px 16px',
    backgroundColor: '#c9a227',
    border: 'none',
    borderRadius: '4px',
    color: '#111',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
};
