export const UserAvatar = ({ name = '?', avatar = '', size = 'md' }) => {
  const sizeClass =
    size === 'sm' ? 'w-7 h-7 text-xs' : size === 'lg' ? 'w-10 h-10 text-sm' : 'w-8 h-8 text-xs';

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover border border-gray-200 shrink-0`}
      />
    );
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';

  return (
    <div
      className={`${sizeClass} rounded-full bg-blue-600 text-white font-semibold flex items-center justify-center shrink-0`}
    >
      {initials}
    </div>
  );
};
