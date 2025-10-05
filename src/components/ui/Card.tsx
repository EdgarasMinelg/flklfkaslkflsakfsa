import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({ children, className = '', hover = false }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-neutral-800/50 bg-neutral-950/40 backdrop-blur-sm ${
        hover ? 'transition-transform duration-300 hover:translate-y-[-2px] hover:shadow-lg hover:shadow-neutral-900/20' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }: CardProps) {
  return <div className={`px-6 py-5 border-b border-neutral-800/50 ${className}`}>{children}</div>;
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={`px-6 py-5 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }: CardProps) {
  return <h3 className={`text-lg font-semibold text-neutral-50 ${className}`}>{children}</h3>;
}
