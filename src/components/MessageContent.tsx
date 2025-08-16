import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MessageContentProps {
  content: string;
  role: 'user' | 'assistant';
}

export const MessageContent: React.FC<MessageContentProps> = ({ content, role }) => {
  return (
    <div className="flex items-start space-x-4 max-w-none">
      <div className="flex-shrink-0">
        {role === 'assistant' ? (
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <span className="text-sm font-bold text-primary-foreground">🤖</span>
          </div>
        ) : (
          <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
            <span className="text-sm font-bold text-secondary-foreground">U</span>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium mb-1">
          {role === 'assistant' ? "Hi, I'm DeepSeek." : 'You'}
        </div>
  <div className="prose prose-sm max-w-none dark:prose-invert break-words">
      <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              // Use 'any' to accommodate react-markdown's component prop typings
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              code({ inline, className, children, ...props }: any) {
                const language = /language-(\w+)/.exec(className || '')?.[1];
                if (inline) {
                  return (
                    <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                      {children}
                    </code>
                  );
                }
                return (
                  <div className="bg-muted rounded-lg p-4 my-2">
                    {language && (
                      <div className="text-xs text-muted-foreground mb-2 font-mono">{language}</div>
                    )}
                    <pre className="text-sm font-mono overflow-x-auto">
                      <code className={className} {...props}>{children}</code>
                    </pre>
                  </div>
                );
              },
        table({ children }) {
                return (
          <div className="my-4 overflow-x-auto">
                    <table className="w-full text-sm border border-border rounded-lg">
                      {children}
                    </table>
                  </div>
                );
              },
              th({ children }) {
                return <th className="px-3 py-2 text-left bg-muted border-b border-border font-medium">{children}</th>;
              },
              td({ children }) {
                return <td className="px-3 py-2 border-b border-border">{children}</td>;
              },
              ul({ children }) {
                return <ul className="list-disc pl-6 my-2">{children}</ul>;
              },
              ol({ children }) {
                return <ol className="list-decimal pl-6 my-2">{children}</ol>;
              }
            }}
          >
            {content || ''}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
};