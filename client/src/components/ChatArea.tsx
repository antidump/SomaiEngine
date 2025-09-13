import { useState, useCallback } from "react";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { Sidebar } from "./Sidebar";
import { ChatModeType, ChatMessageType } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function ChatArea() {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [mode, setMode] = useState<ChatModeType>('auto');
  const [sessionId] = useState(() => crypto.randomUUID());
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest('POST', '/api/chat', {
        message,
        mode,
        sessionId
      });
      return response.json();
    },
    onSuccess: (data) => {
      // Add AI response to messages
      setMessages(prev => [...prev, {
        id: data.id,
        content: data.content,
        role: 'assistant',
        timestamp: new Date(data.timestamp),
        sessionId: data.sessionId,
        metadata: data.metadata
      }]);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive"
      });
      console.error('Chat error:', error);
    }
  });

  const handleSendMessage = useCallback((content: string) => {
    // Add user message immediately
    const userMessage: ChatMessageType = {
      id: crypto.randomUUID(),
      content,
      role: 'user',
      timestamp: new Date(),
      sessionId
    };
    
    setMessages(prev => [...prev, userMessage]);
    
    // Send to API
    chatMutation.mutate(content);
  }, [mode, sessionId, chatMutation]);

  const handleQuickAction = useCallback((action: string) => {
    handleSendMessage(action);
  }, [handleSendMessage]);

  const handleClearChat = useCallback(() => {
    setMessages([]);
    toast({
      title: "Chat cleared",
      description: "All messages have been removed."
    });
  }, [toast]);

  const currentModel = messages.length > 0 
    ? messages[messages.length - 1]?.metadata?.model || 'DeepSeek Chat'
    : 'DeepSeek Chat';

  return (
    <>
      <Sidebar 
        mode={mode}
        onModeChange={setMode}
        onQuickAction={handleQuickAction}
        onClearChat={handleClearChat}
      />
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="h-16 bg-card border-b border-border flex items-center justify-between px-6">
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-semibold text-foreground">Chat with Somai</h2>
            <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full font-medium" data-testid="current-mode">
              {mode === 'auto' ? 'Auto Mode' : 
               mode === 'concept' ? 'Concept Mode' :
               mode === 'code' ? 'Code Mode' :
               mode === 'casual' ? 'Casual Mode' : 'Premium Mode'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-muted-foreground">
              Powered by <span className="text-primary font-medium" data-testid="current-model">{currentModel}</span>
            </span>
          </div>
        </div>

        <MessageList 
          messages={messages} 
          isLoading={chatMutation.isPending} 
        />
        
        <ChatInput 
          onSendMessage={handleSendMessage}
          disabled={chatMutation.isPending}
        />
      </div>
    </>
  );
}
