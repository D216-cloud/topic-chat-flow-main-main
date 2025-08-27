import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, Key, Check, AlertCircle, Eye, EyeOff, Clipboard as ClipboardIcon, Copy as CopyIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SettingsModalProps {
  onApiKeyChange: (apiKey: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  compact?: boolean;
  titleOverride?: string;
  showTrigger?: boolean;
  defaultApiKey?: string;
  readOnlyKey?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  onApiKeyChange, 
  open, 
  onOpenChange, 
  compact, 
  titleOverride,
  showTrigger = true,
  defaultApiKey,
  readOnlyKey = false,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [siteName, setSiteName] = useState('');
  const [model, setModel] = useState<'fast' | 'reasoning'>(() => (localStorage.getItem('chat_model') as 'fast' | 'reasoning') || 'fast');
  const [isTesting, setIsTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const { toast } = useToast();
  const controlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState<boolean>(open ?? false);

  useEffect(() => {
    if (controlled) setInternalOpen(!!open);
  }, [controlled, open]);

  const handleOpenChange = (o: boolean) => {
    if (!controlled) setInternalOpen(o);
    onOpenChange?.(o);
  };

  useEffect(() => {
    if (readOnlyKey) {
      setShowKey(true);
    }
  }, [readOnlyKey]);

  useEffect(() => {
    // Load saved settings from localStorage; if defaultApiKey provided, enforce it
    const savedSiteUrl = localStorage.getItem('site_url') || window.location.origin;
    const savedSiteName = localStorage.getItem('site_name') || "deepak's chat";

    if (defaultApiKey) {
      setApiKey(defaultApiKey);
      localStorage.setItem('openrouter_api_key', defaultApiKey);
      onApiKeyChange(defaultApiKey);
    } else {
      const savedApiKey = localStorage.getItem('openrouter_api_key');
      if (savedApiKey) {
        setApiKey(savedApiKey);
        onApiKeyChange(savedApiKey);
      } else {
        setApiKey('');
      }
    }
    setSiteUrl(savedSiteUrl);
    setSiteName(savedSiteName);
  }, [onApiKeyChange, defaultApiKey]);

  const testApiKey = async () => {
    if (!apiKey.trim()) {
      toast({
        title: "Error",
        description: "Please enter an API key first",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "HTTP-Referer": siteUrl,
          "X-Title": siteName,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          "model": "deepseek/deepseek-r1-0528:free",
          "messages": [
            {
              "role": "user",
              "content": "Hello, this is a test message."
            }
          ],
          "max_tokens": 50
        })
      });

      if (response.ok) {
        toast({
          title: "Success!",
          description: "API key is valid and connected to DeepSeek",
        });
      } else {
        const errorData = await response.json();
        // Try parsing JSON then fallback to text
        let apiMsg = '';
        try {
          const parsed = await response.clone().json();
          apiMsg = parsed.error?.message || (typeof parsed === 'string' ? parsed : JSON.stringify(parsed));
        } catch (j) {
          try {
            apiMsg = await response.clone().text();
          } catch (t) {
            apiMsg = 'API key test failed';
          }
        }

        let friendly = apiMsg;
        if (/No endpoints found matching your data policy/i.test(apiMsg) || /data policy \(Training\)/i.test(apiMsg)) {
          friendly = 'OpenRouter: No endpoints found for your data policy (Training). See https://openrouter.ai/settings/privacy to enable the correct data policy.';
        } else if (/user\s+not\s+found/i.test(apiMsg)) {
          friendly = 'OpenRouter: user not found. Verify your API key and account access to the model.';
        } else if (/unauthorized|invalid api key/i.test(apiMsg)) {
          friendly = 'OpenRouter: invalid API key.';
        } else if (/insufficient|quota|limit|free/i.test(apiMsg)) {
          friendly = 'OpenRouter: quota/limit reached for this key/model.';
        } else if (apiMsg.trim()) {
          friendly = apiMsg;
        }
        throw new Error(friendly);
      }
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Invalid API key or connection error",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const saveSettings = () => {
    localStorage.setItem('openrouter_api_key', apiKey);
    localStorage.setItem('site_url', siteUrl);
    localStorage.setItem('site_name', siteName);
    localStorage.setItem('chat_model', model);
    onApiKeyChange(apiKey);
    
    toast({
      title: "Settings Saved",
      description: "Your API settings have been saved locally",
    });
    
    handleOpenChange(false);
  };

  const clearSettings = () => {
    localStorage.removeItem('openrouter_api_key');
    localStorage.removeItem('site_url');
    localStorage.removeItem('site_name');
    setApiKey('');
  setSiteUrl(window.location.origin);
  setSiteName("deepak's chat");
    onApiKeyChange('');
    
    toast({
      title: "Settings Cleared",
      description: "All API settings have been removed",
    });
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        toast({ title: 'Clipboard empty', description: 'No text found in clipboard', variant: 'destructive' });
        return;
      }
      setApiKey(text.trim());
      toast({ title: 'Pasted', description: 'API key pasted from clipboard' });
    } catch (e) {
      toast({ title: 'Paste failed', description: 'Clipboard access was denied', variant: 'destructive' });
    }
  };

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      toast({ title: 'Copied', description: 'API key copied to clipboard' });
    } catch (e) {
      toast({ title: 'Copy failed', description: 'Clipboard access was denied', variant: 'destructive' });
    }
  };

  return (
    <Dialog open={controlled ? open : internalOpen} onOpenChange={handleOpenChange}>
      {showTrigger && (
        <DialogTrigger asChild>
          <Button variant="outline" size="icon" className="relative">
            <Settings className="w-4 h-4" />
            {apiKey && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
            )}
          </Button>
        </DialogTrigger>
      )}
  <DialogContent className="w-[92vw] sm:max-w-md max-h-[85vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
    {titleOverride || (compact ? 'Your API Key' : 'API Settings')}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="apikey">OpenRouter API Key</Label>
            <div className="relative">
              <Input
                id="apikey"
                type={showKey ? 'text' : 'password'}
                placeholder="sk-or-v1-..."
                value={apiKey}
                onChange={(e) => !readOnlyKey && setApiKey(e.target.value)}
                className="font-mono text-sm pr-10"
                aria-label="OpenRouter API Key"
                readOnly={readOnlyKey}
                disabled={readOnlyKey}
              />
              {!readOnlyKey && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1 h-8 w-8 text-muted-foreground"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              )}
            </div>
            <div className="flex gap-2 mt-2">
              {!readOnlyKey && (
                <Button type="button" variant="outline" size="sm" onClick={pasteFromClipboard}>
                  <ClipboardIcon className="w-4 h-4 mr-2" /> Paste from clipboard
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={copyKey} disabled={!apiKey}>
                <CopyIcon className="w-4 h-4 mr-2" /> Copy key
              </Button>
            </div>
            <div className="mt-2">
              <Label>Key preview</Label>
              <div className="mt-1 w-full rounded-md border bg-muted px-3 py-2 font-mono text-xs overflow-x-auto select-all">
                {showKey
                  ? (apiKey || '—')
                  : (apiKey
                      ? `${'•'.repeat(Math.min(apiKey.length, 24))}${apiKey.length > 24 ? '…' : ''}`
                      : '—')}
              </div>
            </div>
            {!readOnlyKey && (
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

          <div className="space-y-2">
            <Label htmlFor="siteurl">Site URL</Label>
            <Input
              id="siteurl"
              placeholder="https://yourdomain.com"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
            />
          </div>
          {!compact && (
          <div className="space-y-2">
            <Label htmlFor="sitename">Site Name</Label>
            <Input
              id="sitename"
              placeholder="Your App Name"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
            />
          </div>
          )}

          {!compact && (
          <div className="space-y-2">
            <Label>Model</Label>
            <div className="flex gap-2">
              <Button type="button" variant={model === 'fast' ? 'default' : 'outline'} onClick={() => setModel('fast')}>
                Fast
              </Button>
              <Button type="button" variant={model === 'reasoning' ? 'default' : 'outline'} onClick={() => setModel('reasoning')}>
                Reasoning
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Fast → quick, concise answers. Reasoning → deeper, slower responses.</p>
          </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={saveSettings} className="sm:flex-1">
              <Check className="w-4 h-4 mr-2" />
              Save & Close
            </Button>
            {!compact && (
            <Button 
              onClick={testApiKey} 
              disabled={!apiKey.trim() || isTesting}
              variant="outline"
              className="sm:flex-1"
            >
              {isTesting ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
                  Testing...
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Test Connection
                </>
              )}
            </Button>
            )}
          </div>

          {!compact && apiKey && (
            <Button 
              onClick={clearSettings} 
              variant="destructive" 
              className="w-full"
            >
              Clear All Settings
            </Button>
          )}

          {!compact && (
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground">
              <strong>Privacy:</strong> Your API key is stored locally in your browser and never sent to our servers. 
              It's only used to make direct requests to OpenRouter API.
            </p>
          </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};