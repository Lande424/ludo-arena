import { Link } from 'react-router-dom';

/** Renders a router <Link> when `to` is given, otherwise a <button>. */
export default function Button({ variant = 'primary', size, block, to, className = '', children, ...rest }) {
  const cls = ['btn', `btn--${variant}`, size && `btn--${size}`, block && 'btn--block', className]
    .filter(Boolean).join(' ');
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}
