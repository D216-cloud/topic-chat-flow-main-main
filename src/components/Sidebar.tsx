import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, MessageSquare, Trash2, Settings as SettingsIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ChatSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
  messages: unknown[];
}

interface SidebarProps {
  chatSessions: ChatSession[];
  currentChatId: string | null;
  onNewChat: () => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
  onOpenSettings?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  chatSessions,
  currentChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onOpenSettings
}) => {
  const { toast } = useToast();

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const handleDeleteChat = (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    onDeleteChat(chatId);
    toast({
      title: "Chat deleted",
      description: "Chat history has been removed",
    });
  };

  return (
    <div className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-sidebar-foreground">deepseek</h2>
        </div>
        <Button 
          onClick={onNewChat}
          className="w-full bg-sidebar-primary hover:bg-sidebar-primary/90 text-sidebar-primary-foreground"
        >
          <Plus className="w-4 h-4 mr-2" />
          New chat
        </Button>
      </div>

      {/* Chat History */}
      <ScrollArea className="flex-1 p-2">
        <div className="space-y-1">
          {chatSessions.length === 0 ? (
            <div className="p-4 text-center">
              <MessageSquare className="w-8 h-8 text-sidebar-foreground/50 mx-auto mb-2" />
              <p className="text-sm text-sidebar-foreground/70">No chats yet</p>
            </div>
          ) : (
            <>
              {/* Group chats by date */}
              {Object.entries(
                chatSessions.reduce((groups, chat) => {
                  const dateKey = formatDate(chat.timestamp);
                  if (!groups[dateKey]) groups[dateKey] = [];
                  groups[dateKey].push(chat);
                  return groups;
                }, {} as Record<string, ChatSession[]>)
              ).map(([date, chats]) => (
                <div key={date}>
                  <div className="px-2 py-1 text-xs font-medium text-sidebar-foreground/70">
                    {date}
                  </div>
                  {chats.map((chat) => (
                    <div
                      key={chat.id}
                      className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                        currentChatId === chat.id
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'hover:bg-sidebar-accent/50 text-sidebar-foreground'
                      }`}
                      onClick={() => onSelectChat(chat.id)}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {chat.title}
                        </p>
                        <p className="text-xs text-sidebar-foreground/70 truncate">
                          {chat.lastMessage}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 ml-2 h-6 w-6 p-0"
                        onClick={(e) => handleDeleteChat(e, chat.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                  <Separator className="my-2" />
                </div>
              ))}
            </>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center justify-end">
          <div className="flex items-center space-x-2 text-sm text-sidebar-foreground/70">
            <div className="w-6 h-6 bg-sidebar-primary rounded-full flex items-center justify-center">
              <span className="text-xs font-semibold text-sidebar-primary-foreground">U</span>
            </div>
            <span className="hidden sm:inline">My Profile</span>
          </div>
        </div>
      </div>
    </div>
  );
};