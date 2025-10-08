/**
 * Shared utility functions for UI styling and state management
 */

/**
 * Returns Tailwind classes for priority badge styling
 */
export const getPriorityColor = (priority: string): string => {
  switch (priority) {
    case 'high':
      return 'bg-destructive text-destructive-foreground';
    case 'medium':
      return 'bg-warning text-warning-foreground';
    case 'low':
      return 'bg-muted text-muted-foreground';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

/**
 * Returns Tailwind classes for calendar recommendation badges
 */
export const getRecommendationColor = (recommendation: string): string => {
  switch (recommendation) {
    case 'accept':
      return 'border-l-success bg-success-light';
    case 'decline':
      return 'border-l-destructive bg-destructive-light';
    case 'propose':
      return 'border-l-warning bg-warning-light';
    default:
      return 'border-l-muted bg-muted';
  }
};

/**
 * Returns Tailwind classes for schedule item cards
 */
export const getScheduleColor = (type: string): string => {
  switch (type) {
    case 'focus':
      return 'border-l-primary bg-primary-light';
    case 'meeting':
      return 'border-l-secondary bg-secondary-light';
    case 'break':
      return 'border-l-success bg-success-light';
    default:
      return 'border-l-muted bg-muted';
  }
};

/**
 * Returns human-readable text for calendar recommendations
 */
export const getRecommendationText = (recommendation: string): string => {
  switch (recommendation) {
    case 'accept':
      return 'Recommend: Accept ✓';
    case 'decline':
      return 'Recommend: Decline ✗';
    case 'propose':
      return 'Recommend: Propose Alternative ↔';
    default:
      return '';
  }
};
