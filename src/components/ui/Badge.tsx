import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  const variants = {
    default: 'bg-neutral-800/50 text-neutral-300 border-neutral-700/50',
    success: 'bg-emerald-900/30 text-emerald-300 border-emerald-700/50',
    warning: 'bg-amber-900/30 text-amber-300 border-amber-700/50',
    danger: 'bg-red-900/30 text-red-300 border-red-700/50',
    info: 'bg-blue-900/30 text-blue-300 border-blue-700/50',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium uppercase tracking-wider ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
