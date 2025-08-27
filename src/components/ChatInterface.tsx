import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Sun, Moon, Mic, ArrowUp, Zap, Menu } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SettingsModal } from './SettingsModal';
import { Sidebar } from './Sidebar';
import { MessageContent } from './MessageContent';
import { useTheme } from '@/contexts/ThemeContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Progress } from '@/components/ui/progress';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  topic?: string;
  timestamp: Date;
}

interface ChatSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
  messages: Message[];
}

type StoredMessage = Omit<Message, 'timestamp'> & { timestamp: string };
type StoredSession = Omit<ChatSession, 'timestamp' | 'messages'> & {
  timestamp: string;
  messages: StoredMessage[];
};

const topics = [
  'Bollywood', 'Tollywood', 'Gollywood', 'Education', 'Medical',
  'Engineering', 'Technology', 'Sports', 'Travel', 'Food',
  'History', 'Science', 'Gaming'
];

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState<'fast' | 'reasoning'>('fast');
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const isMobile = useIsMobile();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [compactKeyOpen, setCompactKeyOpen] = useState(false);
  const defaultProvidedKey = import.meta.env?.VITE_DEFAULT_OPENROUTER_KEY;

  // Load data from localStorage on component mount
  useEffect(() => {
    const savedSessions = localStorage.getItem('chat_sessions');
    const savedCurrentId = localStorage.getItem('current_chat_id');
    const savedModel = (localStorage.getItem('chat_model') as 'fast' | 'reasoning') || 'fast';
    setModel(savedModel);
    // If a default key is provided, enforce it (override any stored key)
    if (defaultProvidedKey) {
      localStorage.setItem('openrouter_api_key', defaultProvidedKey);
      setApiKey(defaultProvidedKey);
    } else {
      const existing = localStorage.getItem('openrouter_api_key');
      if (existing) setApiKey(existing);
    }
    
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions) as StoredSession[];
        const sessions: ChatSession[] = parsed.map((session) => ({
          ...session,
          timestamp: new Date(session.timestamp),
          messages: session.messages.map((msg) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }));
        setChatSessions(sessions);
        
        if (savedCurrentId) {
          const currentSession = sessions.find((s: ChatSession) => s.id === savedCurrentId);
          if (currentSession) {
            setCurrentChatId(savedCurrentId);
            setMessages(currentSession.messages);
          }
        }
  } catch (error) {
        console.error('Failed to load saved chat sessions:', error);
      }
    }
  }, [defaultProvidedKey]);

  // Save sessions to localStorage whenever they change
  useEffect(() => {
    if (chatSessions.length > 0) {
      localStorage.setItem('chat_sessions', JSON.stringify(chatSessions));
    }
    if (currentChatId) {
      localStorage.setItem('current_chat_id', currentChatId);
    }
  }, [chatSessions, currentChatId]);

  useEffect(() => {
    localStorage.setItem('chat_model', model);
  }, [model]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const generateChatTitle = (firstMessage: string): string => {
    const words = firstMessage.split(' ').slice(0, 6);
    return words.join(' ') + (firstMessage.split(' ').length > 6 ? '...' : '');
  };

  const createNewChat = () => {
    const newChatId = Date.now().toString();
    setCurrentChatId(newChatId);
    setMessages([]);
    setSelectedTopic(null);
  };

  const selectChat = (chatId: string) => {
    const session = chatSessions.find(s => s.id === chatId);
    if (session) {
      setCurrentChatId(chatId);
      setMessages(session.messages);
    }
  };

  const deleteChat = (chatId: string) => {
    const updatedSessions = chatSessions.filter(s => s.id !== chatId);
    setChatSessions(updatedSessions);
    
    if (currentChatId === chatId) {
      if (updatedSessions.length > 0) {
        selectChat(updatedSessions[0].id);
      } else {
        createNewChat();
      }
    }
  };

  const saveCurrentChat = (newMessages: Message[]) => {
    if (!currentChatId || newMessages.length === 0) return;

    const title = generateChatTitle(newMessages[0].content);
    const lastMessage = newMessages[newMessages.length - 1].content;
    
    const updatedSessions = chatSessions.filter(s => s.id !== currentChatId);
    const newSession: ChatSession = {
      id: currentChatId,
      title,
      lastMessage: lastMessage.substring(0, 50) + (lastMessage.length > 50 ? '...' : ''),
      timestamp: new Date(),
      messages: newMessages
    };
    
    setChatSessions([newSession, ...updatedSessions]);
  };

  const handleTopicClick = (topic: string) => {
    setSelectedTopic(topic);
    setInput(prev => prev ? `${prev} (Topic: ${topic})` : `Tell me about ${topic}`);
  };

  const callDeepSeekAPI = async (content: string, onToken?: (t: string) => void): Promise<string> => {
    if (!apiKey) {
      throw new Error('Please configure your OpenRouter API key in settings first');
    }

    const siteUrl = localStorage.getItem('site_url') || window.location.origin;
  const siteName = localStorage.getItem('site_name') || "deepak's chat";

    const chosenModel = model === 'fast' ? 'deepseek/deepseek-chat:free' : 'deepseek/deepseek-r1-0528:free';

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "HTTP-Referer": siteUrl,
        "X-Title": siteName,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: chosenModel,
        stream: !!onToken,
        messages: [
          { role: 'system', content: 'You are a concise, fast assistant. Prefer short, structured answers. If the user says "format table", render data as a GitHub-flavored Markdown table.' },
          { role: 'user', content }
        ]
      })
    });

    if (!response.ok) {
      let errorMessage = `API Error: ${response.status}`;
      try {
        // Try JSON first, then fallback to text for servers that return plain text/HTML
        let apiMsg = '';
        try {
          const errorData = await response.clone().json();
          apiMsg = errorData.error?.message || (typeof errorData === 'string' ? errorData : JSON.stringify(errorData));
        } catch (jsonErr) {
          try {
            const text = await response.clone().text();
            apiMsg = text || '';
          } catch (textErr) {
            apiMsg = '';
          }
        }

        // Friendlier hints for common issues (check text or json message)
        if (/No endpoints found matching your data policy/i.test(apiMsg) || /data policy \(Training\)/i.test(apiMsg)) {
          errorMessage = 'OpenRouter: No endpoints found for your data policy (Training). Visit https://openrouter.ai/settings/privacy and enable the proper data policy for this model.';
        } else if (/user\s+not\s+found/i.test(apiMsg)) {
          errorMessage = 'OpenRouter: user not found. Make sure your API key is valid and has access to the selected model.';
        } else if (/insufficient|quota|limit|free/i.test(apiMsg)) {
          errorMessage = 'OpenRouter: quota/limit issue. The free model may be rate-limited; try again later or use a different key/model.';
        } else if (/unauthorized|invalid api key/i.test(apiMsg)) {
          errorMessage = 'OpenRouter: invalid API key. Double-check your key in settings.';
        } else if (apiMsg.trim()) {
          errorMessage = apiMsg;
        }
      } catch (e) {
        /* ignore parse/read errors */
      }
      throw new Error(errorMessage);
    }

    // If streaming enabled, parse SSE/NDJSON chunks
  if (onToken && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let fullText = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        // OpenRouter streams as SSE 'data: {...}' lines
        const lines = chunk.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const payload = trimmed.replace(/^data:\s*/, '');
          if (payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload);
      // Some providers send "content" directly or under delta
      const delta = json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.message?.content ?? '';
            if (delta) {
              fullText += delta;
              onToken(delta);
            }
          } catch (e) {
            /* ignore malformed SSE chunk */
          }
        }
      }
      return fullText || ' ';
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    // Create new chat if none exists
    if (!currentChatId) {
      createNewChat();
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input,
      role: 'user',
      topic: selectedTopic || undefined,
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setSelectedTopic(null);
    setIsTyping(true);

    try {
      // Prepare a placeholder AI message for streaming updates
  const aiId = (Date.now() + 1).toString();
      const initialAI: Message = { id: aiId, content: '', role: 'assistant', timestamp: new Date() };
      setMessages(prev => [...prev, initialAI]);

      let aggregate = '';
      const updateToken = (t: string) => {
        aggregate += t;
        setMessages(prev => prev.map(m => m.id === aiId ? { ...m, content: aggregate } : m));
      };

  const wantsTable = /\bformat\s+table\b/i.test(input);
  const finalPrompt = wantsTable ? `${input}\n\nPlease present the result as a GitHub-Flavored Markdown table with clear headers.` : input;
  const response = await callDeepSeekAPI(finalPrompt, updateToken);
      if (response && response !== aggregate) {
        aggregate = response;
        setMessages(prev => prev.map(m => m.id === aiId ? { ...m, content: aggregate } : m));
      }
      saveCurrentChat([...newMessages, { id: aiId, content: aggregate, role: 'assistant', timestamp: new Date() }]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get AI response. Please try again.';
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });

    if (errorMessage.includes('API key')) {
        const errorChatMessage: Message = {
          id: (Date.now() + 1).toString(),
      content: "⚠️ API key missing. Click the logo (top-left) to view and use your OpenRouter API key.",
          role: 'assistant',
          timestamp: new Date(),
        };
        const finalMessages = [...newMessages, errorChatMessage];
        setMessages(finalMessages);
        saveCurrentChat(finalMessages);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
  <div className="flex h-screen w-full bg-background overflow-x-hidden">
      {/* Sidebar (Desktop) */}
      {!isMobile && (
  <Sidebar
          chatSessions={chatSessions}
          currentChatId={currentChatId}
          onNewChat={createNewChat}
          onSelectChat={selectChat}
          onDeleteChat={deleteChat}
        />
      )}

      {/* Sidebar (Mobile as Drawer) */}
      {isMobile && (
        <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
          <SheetContent side="left" className="p-0 w-4/5 sm:max-w-sm">
            <div className="h-full">
              <Sidebar
                chatSessions={chatSessions}
                currentChatId={currentChatId}
                onNewChat={() => { createNewChat(); setMobileSidebarOpen(false); }}
                onSelectChat={(id) => { selectChat(id); setMobileSidebarOpen(false); }}
                onDeleteChat={(id) => { deleteChat(id); }}
              />
            </div>
          </SheetContent>
        </Sheet>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-chat-header/90 backdrop-blur border-b border-border p-2 sm:p-4 sticky top-0 z-20">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-3">
              {isMobile && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="w-9 h-9"
                  aria-label="Open chats"
                >
                  <Menu className="w-4 h-4" />
                </Button>
              )}
              <button
                type="button"
                onClick={() => setCompactKeyOpen(true)}
                className="p-1.5 bg-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                title="Open API key"
              >
                <img src="/logo.svg" alt="logo" className="w-6 h-6" />
              </button>
              <div>
                <h1 className="text-base sm:text-xl font-semibold text-foreground">deepak's chat</h1>
                <p className="hidden sm:block text-sm text-muted-foreground">AI-powered conversations</p>
              </div>
            </div>
            <div className="flex items-center space-x-1 sm:space-x-2">
              <Button
                variant={model === 'fast' ? 'default' : 'outline'}
                size="sm"
                className="h-9"
                onClick={() => setModel(model === 'fast' ? 'reasoning' : 'fast')}
                title={model === 'fast' ? 'Switch to Reasoning (slower)' : 'Switch to Fast model'}
              >
                <Zap className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">{model === 'fast' ? 'Fast' : 'Reasoning'}</span>
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={toggleTheme}
                className="w-9 h-9"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
              <SettingsModal 
                onApiKeyChange={setApiKey} 
                open={compactKeyOpen} 
                onOpenChange={setCompactKeyOpen} 
                compact 
                titleOverride="Your API Key"
                showTrigger={false}
                defaultApiKey={defaultProvidedKey}
                readOnlyKey={!!defaultProvidedKey}
              />
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto chat-scroll">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🧠</span>
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2">Hi, I'm DeepSeek.</h2>
                <p className="text-muted-foreground mb-4">
                  {apiKey 
                    ? "How can I help you today?"
                    : "Click the logo (top-left) to enter your OpenRouter API key and start chatting."
                  }
                </p>
                {!apiKey && (
                  <p className="text-xs text-muted-foreground">
                    Get your free API key from{' '}
                    <a 
                      href="https://openrouter.ai/keys" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      openrouter.ai/keys
                    </a>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-8">
              {messages.map((message) => (
                <div key={message.id} className="message-enter">
                  <MessageContent content={message.content} role={message.role} />
                </div>
              ))}

              {isTyping && !messages.some(m => m.role === 'assistant' && m.content === '') && (
                <div className="message-enter">
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-primary-foreground">🧠</span>
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium mb-2">Hi, I'm DeepSeek.</div>
                      <div className="typing-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Topic Buttons */}
        {messages.length === 0 && (
          <div className="p-4 border-t border-border">
            <div className="flex flex-wrap gap-2 justify-center">
              {topics.map((topic) => (
                <Button
                  key={topic}
                  variant="outline"
                  size="sm"
                  onClick={() => handleTopicClick(topic)}
                  className="topic-button text-xs"
                >
                  {topic}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 sm:p-6 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          <div className="max-w-4xl mx-auto">
            <div className="relative">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Message deepak's chat"
                className="w-full h-14 pl-4 pr-20 text-base bg-input border-border rounded-xl resize-none"
                disabled={isTyping}
              />
              <div className="absolute right-2 top-2 flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-muted-foreground hover:text-foreground"
                >
                  <Mic className="w-4 h-4" />
                </Button>
                <Button
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  size="icon"
                  className="h-10 w-10 bg-primary hover:bg-primary-hover rounded-lg"
                >
                  <ArrowUp className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <p className="text-xs text-center text-muted-foreground mt-2">
              AI-generated, for reference only.
            </p>
          </div>
        </div>

        {/* Bottom thinking/loading bar */}
        <div className="fixed left-0 right-0 bottom-0 z-30 pointer-events-none">
          <div className="mx-auto max-w-4xl px-4 pb-[env(safe-area-inset-bottom)]">
            <div className={`h-1 overflow-hidden rounded-full bg-transparent transition-opacity duration-300 ${isTyping ? 'opacity-100' : 'opacity-0'}`}>
              {/* Simulate an indeterminate bar by animating value */}
              <div className="relative w-full">
                <div className="absolute inset-0 h-1 bg-primary/20 rounded-full" />
                <div className="h-1 bg-primary rounded-full animate-[progress_1.2s_ease_infinite]" style={{ width: '30%' }} />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};