import { useEffect, useRef } from "react";
import { ChatMessageType } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";

interface MessageListProps {
  messages: ChatMessageType[];
  isLoading: boolean;
}

export function MessageList({ messages, isLoading }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4" data-testid="message-list">
      {/* Welcome Message */}
      <div className="message-fade-in">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-accent to-primary rounded-full flex items-center justify-center flex-shrink-0">
            <i className="fas fa-robot text-white text-sm"></i>
          </div>
          <div className="flex-1">
            <Card className="p-4">
              <p className="text-foreground mb-2">👋 Hello! I'm Somai, your Somnia blockchain assistant. I can help you with:</p>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>• Smart contract development and deployment</li>
                <li>• Network information and RPC queries</li>
                <li>• Wallet setup and testnet token requests</li>
                <li>• Documentation and technical guidance</li>
              </ul>
              <p className="text-sm text-muted-foreground mt-3">Ask me anything about Somnia!</p>
            </Card>
            <div className="flex items-center space-x-2 mt-2">
              <span className="text-xs text-muted-foreground">Somai</span>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground">now</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      {messages.map((message) => (
        <div key={message.id} className="message-fade-in" data-testid={`message-${message.role}`}>
          {message.role === 'user' ? (
            <div className="flex items-start space-x-3 justify-end">
              <div className="flex-1 max-w-lg">
                <Card className="bg-primary text-primary-foreground p-4 ml-auto">
                  <p data-testid="message-content">{message.content}</p>
                </Card>
                <div className="flex items-center space-x-2 mt-2 justify-end">
                  <span className="text-xs text-muted-foreground">You</span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground" data-testid="message-timestamp">
                    {formatDistanceToNow(message.timestamp, { addSuffix: true })}
                  </span>
                </div>
              </div>
              <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center flex-shrink-0">
                <i className="fas fa-user text-muted-foreground text-sm"></i>
              </div>
            </div>
          ) : (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-accent to-primary rounded-full flex items-center justify-center flex-shrink-0">
                <i className="fas fa-robot text-white text-sm"></i>
              </div>
              <div className="flex-1">
                <Card className="p-4">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <div 
                      className="whitespace-pre-wrap"
                      data-testid="message-content"
                    >
                      <SafeMessageContent content={message.content} />
                    </div>
                  </div>

                  {/* Sources */}
                  {message.metadata?.sources && message.metadata.sources.length > 0 && (
                    <div className="mt-4 p-3 bg-secondary rounded-md">
                      <div className="flex items-start space-x-2">
                        <i className="fas fa-info-circle text-primary mt-0.5"></i>
                        <div className="text-sm">
                          <strong className="text-foreground">Sources:</strong>
                          <div className="text-muted-foreground mt-1 space-y-1" data-testid="message-sources">
                            {message.metadata.sources.map((source: any, index: number) => (
                              <div key={index}>
                                • <a href={source.url} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                                  {source.title}
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
                <div className="flex items-center space-x-2 mt-2">
                  <span className="text-xs text-muted-foreground">Somai</span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground" data-testid="message-timestamp">
                    {formatDistanceToNow(message.timestamp, { addSuffix: true })}
                  </span>
                  {message.metadata?.model && (
                    <>
                      <span className="text-xs text-muted-foreground">•</span>
                      <span className="text-xs text-primary" data-testid="message-model">{message.metadata.model}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Loading State */}
      {isLoading && (
        <div className="message-fade-in typing-indicator" data-testid="loading-indicator">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-accent to-primary rounded-full flex items-center justify-center flex-shrink-0">
              <i className="fas fa-robot text-white text-sm"></i>
            </div>
            <div className="flex-1">
              <Card className="p-4">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                  <span className="text-sm text-muted-foreground">Somai is thinking...</span>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}

// Safe React component that renders formatted message content without XSS vulnerabilities
function SafeMessageContent({ content }: { content: string }) {
  // Parse content into segments with formatting
  const parseContent = (text: string) => {
    const segments: Array<{ type: string; content: string; language?: string }> = [];
    let lastIndex = 0;
    
    // Parse code blocks first (they take precedence)
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;
    
    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        const beforeText = text.slice(lastIndex, match.index);
        if (beforeText) segments.push({ type: 'text', content: beforeText });
      }
      
      // Add code block
      segments.push({ 
        type: 'codeblock', 
        content: match[2], 
        language: match[1] 
      });
      
      lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (lastIndex < text.length) {
      const remainingText = text.slice(lastIndex);
      if (remainingText) segments.push({ type: 'text', content: remainingText });
    }
    
    // If no code blocks found, treat entire content as text
    if (segments.length === 0) {
      segments.push({ type: 'text', content: text });
    }
    
    return segments;
  };
  
  // Render inline formatting for text segments
  const renderInlineFormatting = (text: string) => {
    const parts: Array<{ type: string; content: string }> = [];
    let currentText = text;
    let offset = 0;
    
    // Track all formatting positions
    const formatMatches: Array<{ start: number; end: number; type: string; content: string }> = [];
    
    // Find inline code first (highest priority)
    const inlineCodeRegex = /`([^`]+)`/g;
    let match;
    while ((match = inlineCodeRegex.exec(currentText)) !== null) {
      formatMatches.push({
        start: match.index,
        end: match.index + match[0].length,
        type: 'code',
        content: match[1]
      });
    }
    
    // Find bold text
    const boldRegex = /\*\*(.*?)\*\*/g;
    while ((match = boldRegex.exec(currentText)) !== null) {
      // Check if this overlaps with any code blocks
      const overlaps = formatMatches.some(fm => 
        fm.type === 'code' && 
        ((match.index >= fm.start && match.index < fm.end) ||
         (match.index + match[0].length > fm.start && match.index + match[0].length <= fm.end) ||
         (match.index < fm.start && match.index + match[0].length > fm.end))
      );
      
      if (!overlaps) {
        formatMatches.push({
          start: match.index,
          end: match.index + match[0].length,
          type: 'bold',
          content: match[1]
        });
      }
    }
    
    // Find italic text
    const italicRegex = /\*(.*?)\*/g;
    while ((match = italicRegex.exec(currentText)) !== null) {
      // Check if this overlaps with any existing formatting
      const overlaps = formatMatches.some(fm => 
        ((match.index >= fm.start && match.index < fm.end) ||
         (match.index + match[0].length > fm.start && match.index + match[0].length <= fm.end) ||
         (match.index < fm.start && match.index + match[0].length > fm.end))
      );
      
      if (!overlaps) {
        formatMatches.push({
          start: match.index,
          end: match.index + match[0].length,
          type: 'italic',
          content: match[1]
        });
      }
    }
    
    // Sort by start position
    formatMatches.sort((a, b) => a.start - b.start);
    
    // Build parts array
    let lastEnd = 0;
    formatMatches.forEach(fm => {
      // Add text before this format
      if (fm.start > lastEnd) {
        const plainText = currentText.slice(lastEnd, fm.start);
        if (plainText) parts.push({ type: 'text', content: plainText });
      }
      
      // Add formatted content
      parts.push({ type: fm.type, content: fm.content });
      lastEnd = fm.end;
    });
    
    // Add remaining text
    if (lastEnd < currentText.length) {
      const remainingText = currentText.slice(lastEnd);
      if (remainingText) parts.push({ type: 'text', content: remainingText });
    }
    
    // If no formatting found, return as plain text
    if (parts.length === 0) {
      parts.push({ type: 'text', content: currentText });
    }
    
    return parts;
  };
  
  const segments = parseContent(content);
  
  return (
    <>
      {segments.map((segment, segmentIndex) => {
        if (segment.type === 'codeblock') {
          return (
            <div key={segmentIndex} className="syntax-highlight bg-muted p-3 rounded my-2 font-mono text-sm overflow-x-auto">
              <pre>{segment.content}</pre>
            </div>
          );
        } else {
          // Process inline formatting for text segments
          const inlineParts = renderInlineFormatting(segment.content);
          return (
            <span key={segmentIndex}>
              {inlineParts.map((part, partIndex) => {
                const lines = part.content.split('\n');
                return (
                  <span key={partIndex}>
                    {lines.map((line, lineIndex) => (
                      <span key={lineIndex}>
                        {lineIndex > 0 && <br />}
                        {part.type === 'code' ? (
                          <code className="px-1 py-0.5 bg-muted rounded text-sm font-mono">
                            {line}
                          </code>
                        ) : part.type === 'bold' ? (
                          <strong>{line}</strong>
                        ) : part.type === 'italic' ? (
                          <em>{line}</em>
                        ) : (
                          line
                        )}
                      </span>
                    ))}
                  </span>
                );
              })}
            </span>
          );
        }
      })}
    </>
  );
}
