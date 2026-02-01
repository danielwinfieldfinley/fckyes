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
  const messagesEndRef = useRef(null);
  const saveTimerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load profile and conversation on mount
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

  // Debounced save to Supabase when messages change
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
              <button onClick={exportConversation} style={styles.exportButton}>
                Export
              </button>
              <button onClick={startNewConversation} style={styles.clearButton}>
                New Conversation
              </button>
            </>
          )}
          <button onClick={handleLogout} style={styles.clearButton}>
            Log Out
          </button>
        </div>
      </div>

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
};
