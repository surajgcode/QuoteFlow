import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: string;
  loading?: boolean;
  children: React.ReactNode;
}

const variantCls = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
};

const sizeCls = {
  sm: '!px-3 !py-1.5 !text-label-sm',
  md: '',
  lg: '!px-6 !py-3 !text-title-md',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${variantCls[variant]} ${sizeCls[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="material-symbols-outlined !text-[18px] animate-spin">refresh</span>
      ) : icon ? (
        <span className="material-symbols-outlined !text-[18px]">{icon}</span>
      ) : null}
      {children}
    </button>
  );
}
