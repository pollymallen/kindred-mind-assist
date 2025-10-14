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

/**
 * Format date to relative time (e.g., "10:30 AM", "Yesterday", "Mar 15")
 */
export const formatRelativeDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const emailDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffDays = Math.floor((today.getTime() - emailDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    // Today - show time
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } else if (diffDays === 1) {
    // Yesterday
    return 'Yesterday';
  } else if (diffDays < 7) {
    // This week - show day name
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  } else if (diffDays < 365) {
    // This year - show month and day
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } else {
    // Older - show month, day, year
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
};

/**
 * Truncate email address to show name only or short email
 */
export const formatEmailSender = (from: string): { name: string; email: string } => {
  const match = from.match(/^"?([^"<]+)"?\s*<?([^>]+)>?$/);

  if (match) {
    return {
      name: match[1].trim(),
      email: match[2].trim()
    };
  }

  // If no name, use email
  return {
    name: from,
    email: from
  };
};
