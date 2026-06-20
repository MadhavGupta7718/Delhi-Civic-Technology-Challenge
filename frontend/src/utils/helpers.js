export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(dateString) {
  if (!dateString) return '';
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);
  
  const intervals = [
    { label: 'year', seconds: 31536000 },
    { label: 'month', seconds: 2592000 },
    { label: 'week', seconds: 604800 },
    { label: 'day', seconds: 86400 },
    { label: 'hour', seconds: 3600 },
    { label: 'minute', seconds: 60 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count > 0) {
      return `${count} ${interval.label}${count > 1 ? 's' : ''} ago`;
    }
  }
  return 'just now';
}

export function isSLABreached(slaDeadline, status) {
  if (!slaDeadline) return false;
  if (['resolved', 'closed', 'rejected'].includes(status)) return false;
  return new Date(slaDeadline) < new Date();
}

export function getSLARemaining(slaDeadline, status) {
  if (!slaDeadline) return null;
  if (['resolved', 'closed', 'rejected'].includes(status)) return { text: 'Completed', breached: false };
  
  const diff = new Date(slaDeadline) - new Date();
  if (diff < 0) {
    const hours = Math.abs(Math.floor(diff / 3600000));
    return { text: `Overdue by ${hours}h`, breached: true };
  }
  
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return { text: `${hours}h remaining`, breached: false, urgent: hours < 6 };
  const days = Math.floor(hours / 24);
  return { text: `${days}d ${hours % 24}h remaining`, breached: false, urgent: days < 1 };
}

export function capitalize(str) {
  if (!str) return '';
  return str.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}
