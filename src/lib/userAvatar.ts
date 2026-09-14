type Gender = 'male' | 'female' | 'other' | null | undefined;

export function getDefaultAvatarEmoji(gender: Gender) {
  if (gender === 'male') return '👨';
  if (gender === 'female') return '👩';
  return '🧑';
}
