import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', to = '/', variant = 'dark' }) {
  const sizes = {
    sm: 'h-9 sm:h-10',
    md: 'h-11 sm:h-12',
    lg: 'h-14 sm:h-16',
  };
  const heightClass = sizes[size] || sizes.md;
  const isLight = variant === 'light';

  return (
    <Link to={to} className="inline-flex items-center group focus:outline-none">
      <img
        src={isLight ? '/images/playx-logo-light.png?v=7' : '/images/playx-logo.png?v=7'}
        alt="PlayX Gaming Accessories"
        className={`${heightClass} w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03] select-none`}
        draggable={false}
      />
    </Link>
  );
}
