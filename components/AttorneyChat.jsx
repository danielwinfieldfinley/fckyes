'use client';

import React, { useState, useEffect, useRef } from 'react';

export default function AttorneyChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [clientName, setClientName] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversation history on mount
  useEffect(() => {
    try {
      const savedName = localStorage.getItem('fckyes-client-name');
      if (savedName) {
        setClientName(savedName);
      }
      
      const savedHistory = localStorage.getItem('fckyes-conversation');
      if (savedHistory) {
        setMessages(JSON.parse(savedHistory));
      }
    } catch (error) {
      console.log('No existing history found, starting fresh');
    }
    setIsInitialized(true);
  }, []);

  // Save conversation history when it changes
  useEffect(() => {
    if (messages.length > 0 && isInitialized) {
      try {
        localStorage.setItem('fckyes-conversation', JSON.stringify(messages));
      } catch (error) {
        console.error('Failed to save history:', error);
      }
    }
  }, [messages, isInitialized]);

  // Save client name when it changes
  useEffect(() => {
    if (clientName && isInitialized) {
      try {
        localStorage.setItem('fckyes-client-name', clientName);
      } catch (error) {
        console.error('Failed to save name:', error);
      }
    }
  }, [clientName, isInitialized]);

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
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: apiMessages,
          clientName: clientName,
        }),
      });

      const data = await response.json();
      
      if (data.content && data.content[0]) {
        const assistantMessage = {
          role: 'assistant',
          content: data.content[0].text
        };
        setMessages([...newMessages, assistantMessage]);
      } else if (data.error) {
        setMessages([...newMessages, {
          role: 'assistant',
          content: `Error: ${data.error}. Please check your API key configuration.`
        }]);
      }
    } catch (error) {
      console.error('API Error:', error);
      setMessages([...newMessages, {
        role: 'assistant',
        content: 'Connection error. Please check your API configuration.'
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

  const clearHistory = () => {
    if (confirm('Clear all conversation history? This cannot be undone.')) {
      setMessages([]);
      setClientName('');
      localStorage.removeItem('fckyes-conversation');
      localStorage.removeItem('fckyes-client-name');
    }
  };

  const startNewConversation = () => {
    if (!clientName.trim()) {
      alert('Please enter your name first.');
      return;
    }
    setMessages([]);
    sendInitialMessage();
  };

  const sendInitialMessage = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Hello, I just connected with you as my F*CK YES attorney.' }],
          clientName: clientName,
        }),
      });

      const data = await response.json();
      
      if (data.content && data.content[0]) {
        setMessages([
          { role: 'user', content: 'Hello, I just connected with you as my F*CK YES attorney.' },
          { role: 'assistant', content: data.content[0].text }
        ]);
      } else if (data.error) {
        setMessages([{
          role: 'assistant',
          content: `Error: ${data.error}. Please configure your API key.`
        }]);
      }
    } catch (error) {
      console.error('API Error:', error);
      setMessages([{
        role: 'assistant',
        content: 'Connection error. Please check your API configuration.'
      }]);
    }
    setIsLoading(false);
  };

  const exportConversation = () => {
    const text = messages.map(m => `${m.role === 'user' ? clientName : 'Attorney'}: ${m.content}`).join('\n\n---\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fckyes-conversation-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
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
          <span style={styles.subtitle}>Your Personal Relationship Attorney</span>
        </div>
        <div style={styles.headerControls}>
          {messages.length > 0 && (
            <>
              <button onClick={exportConversation} style={styles.exportButton}>
                Export
              </button>
              <button onClick={clearHistory} style={styles.clearButton}>
                Clear History
              </button>
            </>
          )}
        </div>
      </div>

      {messages.length === 0 ? (
        <div style={styles.welcomeContainer}>
          <div style={styles.welcomeBox}>
            <h2 style={styles.welcomeTitle}>Welcome to F*CK YES</h2>
            <p style={styles.welcomeText}>
              I'm your personal relationship attorney. I'll get to know you deeply - your desires, 
              limits, patterns, and history. When you're preparing for encounters or negotiating 
              with others, I advocate for your interests.
            </p>
            <p style={styles.welcomeText}>
              Everything you tell me is confidential. I only share what you explicitly authorize.
            </p>
            <div style={styles.nameInput}>
              <label style={styles.nameLabel}>What should I call you?</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Your name"
                style={styles.nameField}
                onKeyPress={(e) => e.key === 'Enter' && startNewConversation()}
              />
            </div>
            <button 
              onClick={startNewConversation} 
              style={{
                ...styles.startButton,
                opacity: clientName.trim() ? 1 : 0.5,
                cursor: clientName.trim() ? 'pointer' : 'not-allowed',
              }}
              disabled={!clientName.trim()}
            >
              Begin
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
                  {message.role === 'user' ? clientName || 'You' : 'Your Attorney'}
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
  },
  welcomeTitle: {
    margin: '0 0 24px 0',
    fontSize: '28px',
    fontWeight: '400',
    color: '#c9a227',
    textAlign: 'center',
  },
  welcomeText: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    lineHeight: '1.7',
    color: '#bbb',
  },
  nameInput: {
    margin: '32px 0 24px 0',
  },
  nameLabel: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    color: '#888',
  },
  nameField: {
    width: '100%',
    padding: '12px 16px',
    backgroundColor: '#1a1a1a',
    border: '1px solid #444',
    borderRadius: '4px',
    color: '#e0e0e0',
    fontSize: '16px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  },
  startButton: {
    width: '100%',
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
