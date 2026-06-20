export const CATEGORIES = [
  'Civic Infrastructure',
  'Public Services',
  'Law Enforcement',
  'Utilities',
];

export const STATUSES = [
  { value: 'pending', label: 'Pending', color: 'amber' },
  { value: 'assigned', label: 'Assigned', color: 'blue' },
  { value: 'in_progress', label: 'In Progress', color: 'indigo' },
  { value: 'resolved', label: 'Resolved', color: 'emerald' },
  { value: 'closed', label: 'Closed', color: 'slate' },
  { value: 'rejected', label: 'Rejected', color: 'rose' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Low', color: 'slate' },
  { value: 'medium', label: 'Medium', color: 'amber' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'critical', label: 'Critical', color: 'rose' },
];

export const STATUS_FLOW = {
  pending: ['assigned', 'rejected'],
  assigned: ['in_progress', 'rejected'],
  in_progress: ['resolved', 'assigned'],
  resolved: ['closed'],
  closed: [],
  rejected: ['pending'],
};

export const CATEGORY_ICONS = {
  'Civic Infrastructure': '🏗️',
  'Public Services': '🏛️',
  'Law Enforcement': '🚔',
  'Utilities': '⚡',
};
