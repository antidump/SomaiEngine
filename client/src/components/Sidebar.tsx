import { useState } from "react";
import { useTheme } from "./ThemeProvider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChatModeType } from "@shared/schema";

interface SidebarProps {
  mode: ChatModeType;
  onModeChange: (mode: ChatModeType) => void;
  onQuickAction: (action: string) => void;
  onClearChat: () => void;
}

export function Sidebar({ mode, onModeChange, onQuickAction, onClearChat }: SidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const [apiStatus] = useState<'connected' | 'disconnected'>('connected');

  const handleQuickAction = (action: string) => {
    const actions: Record<string, string> = {
      'balance': 'How do I check my wallet balance on Somnia testnet?',
      'network': 'What is the current status of the Somnia network?',
      'faucet': 'How do I get testnet tokens from the Somnia faucet?',
      'docs': 'Where can I find the Somnia documentation?'
    };
    
    onQuickAction(actions[action] || action);
  };

  return (
    <div className="w-80 bg-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
            <i className="fas fa-robot text-primary-foreground text-lg"></i>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Somai Studio</h1>
            <p className="text-sm text-muted-foreground">Somnia AI Assistant</p>
          </div>
        </div>
      </div>

      {/* Mode Selection */}
      <div className="p-4 border-b border-border">
        <label className="text-sm font-medium text-foreground mb-2 block">Conversation Mode</label>
        <Select value={mode} onValueChange={onModeChange}>
          <SelectTrigger data-testid="mode-selector">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto (Smart Routing)</SelectItem>
            <SelectItem value="concept">Concept & Reasoning</SelectItem>
            <SelectItem value="code">Code & Documentation</SelectItem>
            <SelectItem value="casual">Casual & Fast</SelectItem>
            <SelectItem value="premium">Premium Demo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium text-foreground mb-3">Quick Actions</h3>
        <div className="space-y-2">
          <Button 
            variant="secondary" 
            className="w-full justify-start text-left h-auto p-2"
            onClick={() => handleQuickAction('balance')}
            data-testid="quick-action-balance"
          >
            <i className="fas fa-wallet mr-2 text-muted-foreground"></i>
            Check Wallet Balance
          </Button>
          <Button 
            variant="secondary" 
            className="w-full justify-start text-left h-auto p-2"
            onClick={() => handleQuickAction('network')}
            data-testid="quick-action-network"
          >
            <i className="fas fa-network-wired mr-2 text-muted-foreground"></i>
            Network Status
          </Button>
          <Button 
            variant="secondary" 
            className="w-full justify-start text-left h-auto p-2"
            onClick={() => handleQuickAction('faucet')}
            data-testid="quick-action-faucet"
          >
            <i className="fas fa-faucet-drip mr-2 text-muted-foreground"></i>
            Request Testnet Tokens
          </Button>
          <Button 
            variant="secondary" 
            className="w-full justify-start text-left h-auto p-2"
            onClick={() => handleQuickAction('docs')}
            data-testid="quick-action-docs"
          >
            <i className="fas fa-book mr-2 text-muted-foreground"></i>
            Documentation Help
          </Button>
        </div>
      </div>

      {/* Settings */}
      <div className="mt-auto p-4 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-muted-foreground">Dark Mode</span>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className={`w-10 h-6 p-0 relative transition-colors ${
              theme === 'dark' ? 'bg-primary' : 'bg-muted'
            }`}
            data-testid="theme-toggle"
          >
            <div 
              className={`w-4 h-4 bg-background rounded-full absolute transition-transform ${
                theme === 'dark' ? 'translate-x-4' : 'translate-x-1'
              } top-1`}
            />
          </Button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">API Status</span>
          <div className="flex items-center space-x-1">
            <div className={`w-2 h-2 rounded-full ${
              apiStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <span className="text-xs text-muted-foreground">
              {apiStatus === 'connected' ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          className="w-full mt-3"
          onClick={onClearChat}
          data-testid="button-clear-chat"
        >
          <i className="fas fa-trash-alt mr-2"></i>
          Clear Chat
        </Button>
      </div>
    </div>
  );
}
