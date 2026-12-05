import { withoutTitle } from '../shared/format/portal-format';

function words(nameEn: string): string[] {
  return nameEn.trim().split(/\s+/).filter(Boolean);
}

export function displayName(nameEn: string): string {
  const parts = words(nameEn);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : (parts[0] ?? '');
}

export function initials(nameEn: string): string {
  const parts = words(nameEn);
  return (parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts).map((part) => part[0].toUpperCase()).join('');
}

export function instructorInitials(nameEn: string): string {
  return initials(withoutTitle(nameEn));
}
