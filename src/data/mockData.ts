export interface Email {
  id: string | number;
  threadId?: string;
  from: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  draft: string | null;
  priority: 'high' | 'medium' | 'low';
  tone: 'professional' | 'friendly' | null;
  classification?: {
    needsReply: boolean;
    confidence: 'high' | 'medium' | 'low';
    reason: string;
    method: 'rule-based' | 'ai';
  };
  // New AI action recommendation
  recommendation?: {
    action: 'reply' | 'forward' | 'label' | 'calendar' | 'task' | 'skip';
    confidence: 'high' | 'medium' | 'low';
    reason: string;
    metadata?: any;
    suggestedLabels?: string[];
  };
}

export interface CalendarInvite {
  id: number;
  title: string;
  organizer: string;
  date: string;
  time: string;
  recommendation: 'accept' | 'decline' | 'propose';
  reason: string;
  conflict: boolean;
  suggestedTimes: string[] | null;
  declineMessage: string | null;
}

export interface Task {
  id: number;
  title: string;
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  completed: boolean;
}

export interface ScheduleItem {
  time: string;
  event: string;
  type: 'focus' | 'meeting' | 'break';
}

export const mockEmails: Email[] = [
  {
    id: 1,
    from: "sarah@techstartup.com",
    subject: "Partnership Opportunity - Q1 2024",
    snippet: "Hi! I'd love to discuss a potential partnership for the upcoming quarter...",
    receivedAt: "2 hours ago",
    draft: "Hi Sarah,\n\nThank you for reaching out! I'm definitely interested in exploring partnership opportunities for Q1 2024. Could we schedule a call next week to discuss this in more detail?\n\nLooking forward to connecting!\n\nBest regards",
    priority: 'high',
    tone: 'professional'
  },
  {
    id: 2,
    from: "mike@clientcompany.com",
    subject: "Follow-up: Project Timeline",
    snippet: "Just wanted to check in on the timeline we discussed last week...",
    receivedAt: "5 hours ago",
    draft: "Hi Mike,\n\nThanks for following up! The timeline we discussed is still on track. I'll send you a detailed update by end of day with the next milestones.\n\nBest",
    priority: 'high',
    tone: 'friendly'
  },
  {
    id: 3,
    from: "events@conference.com",
    subject: "Speaking Opportunity at Innovation Summit",
    snippet: "We'd be honored to have you speak at our annual Innovation Summit...",
    receivedAt: "1 day ago",
    draft: "Hello,\n\nThank you so much for this opportunity! I'd be delighted to speak at the Innovation Summit. Could you please share more details about the expected topics and timeline?\n\nI look forward to hearing from you.\n\nWarm regards",
    priority: 'medium',
    tone: 'professional'
  },
  {
    id: 4,
    from: "newsletter@industry.com",
    subject: "Featured Article Request",
    snippet: "We'd love to feature your insights in our next industry newsletter...",
    receivedAt: "2 days ago",
    draft: "Hi there,\n\nI appreciate you thinking of me for this feature! I'd be happy to contribute. What's the deadline for submissions, and are there any specific topics you'd like me to focus on?\n\nThank you!",
    priority: 'low',
    tone: 'friendly'
  },
  {
    id: 5,
    from: "team@vendor.com",
    subject: "Renewal Notice: Annual Subscription",
    snippet: "Your annual subscription is coming up for renewal next month...",
    receivedAt: "3 days ago",
    draft: "Hello,\n\nThank you for the reminder. I'd like to review the renewal terms before proceeding. Could you send me the updated pricing and any new features that have been added?\n\nBest regards",
    priority: 'medium',
    tone: 'professional'
  }
];

export const mockCalendarInvites: CalendarInvite[] = [
  {
    id: 1,
    title: "Strategic Planning Meeting",
    organizer: "Emma Wilson",
    date: "Tomorrow",
    time: "2:00 PM - 3:00 PM",
    recommendation: 'accept',
    reason: "Aligns with your Q1 priorities and Emma is a key stakeholder",
    conflict: false,
    suggestedTimes: null,
    declineMessage: null
  },
  {
    id: 2,
    title: "Vendor Demo: New CRM System",
    organizer: "John Sales",
    date: "Thursday",
    time: "10:00 AM - 11:00 AM",
    recommendation: 'decline',
    reason: "You recently evaluated CRM systems and this doesn't align with current needs",
    conflict: false,
    suggestedTimes: null,
    declineMessage: "Thank you for thinking of us! We've recently completed our CRM evaluation and won't be making changes at this time. I appreciate you reaching out."
  },
  {
    id: 3,
    title: "Team Brainstorming Session",
    organizer: "Lisa Chen",
    date: "Friday",
    time: "1:00 PM - 2:30 PM",
    recommendation: 'propose',
    reason: "Conflicts with your deep work block. Suggest alternative times to participate",
    conflict: true,
    suggestedTimes: ["Friday 3:00 PM", "Monday 10:00 AM", "Tuesday 2:00 PM"],
    declineMessage: null
  }
];

export const mockTasks: Task[] = [
  {
    id: 1,
    title: "Finalize Q1 budget proposal",
    priority: 'high',
    dueDate: "Today",
    completed: false
  },
  {
    id: 2,
    title: "Review client contracts",
    priority: 'high',
    dueDate: "Tomorrow",
    completed: false
  },
  {
    id: 3,
    title: "Prepare presentation for board meeting",
    priority: 'medium',
    dueDate: "This week",
    completed: false
  },
  {
    id: 4,
    title: "Schedule team 1:1s for next month",
    priority: 'medium',
    dueDate: "Next week",
    completed: false
  },
  {
    id: 5,
    title: "Update company handbook",
    priority: 'low',
    dueDate: "Next week",
    completed: false
  }
];

export const mockSchedule: ScheduleItem[] = [
  {
    time: "9:00 AM",
    event: "Deep Work Block",
    type: 'focus'
  },
  {
    time: "11:00 AM",
    event: "Client Call - Acme Corp",
    type: 'meeting'
  },
  {
    time: "12:00 PM",
    event: "Lunch Break",
    type: 'break'
  },
  {
    time: "1:00 PM",
    event: "Team Sync",
    type: 'meeting'
  },
  {
    time: "3:00 PM",
    event: "Focus Time - Strategy",
    type: 'focus'
  }
];
