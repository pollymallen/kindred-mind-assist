/**
 * Shared UI constants and color combinations
 */

export const BADGE_STYLES = {
  success: 'bg-success-light text-success border-success',
  warning: 'bg-warning-light text-warning border-warning',
  destructive: 'bg-destructive-light text-destructive border-destructive',
  primary: 'bg-primary-light text-primary border-primary',
  secondary: 'bg-secondary-light text-secondary border-secondary',
} as const;

export const ICON_CIRCLE_STYLES = {
  success: 'bg-success-light',
  warning: 'bg-warning-light',
  destructive: 'bg-destructive-light',
  primary: 'bg-primary-light',
  secondary: 'bg-secondary-light',
} as const;

export const BUTTON_STYLES = {
  success: 'bg-success hover:bg-success/90 text-success-foreground',
  warning: 'bg-warning hover:bg-warning/90 text-warning-foreground',
  destructive: 'bg-destructive hover:bg-destructive/90 text-destructive-foreground',
  primary: 'bg-primary hover:bg-primary/90 text-primary-foreground',
  secondary: 'bg-secondary hover:bg-secondary/90 text-secondary-foreground',
} as const;
