import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useUiStore } from '../../store/useUiStore.js';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const openHowTo = useUiStore((s) => s.openHowTo);
  const close = () => setOpen(false);
  const cls = ({ isActive }) => `nav__link ${isActive ? 'is-active' : ''}`;

  return (
    <header className="nav">
      <div className="nav__inner">
        <Logo />
        <button className="nav__burger" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '✕' : '☰'}
        </button>
        <nav className={`nav__links ${open ? 'is-open' : ''}`} aria-label="Main">
          <NavLink to="/" end className={cls} onClick={close}>Home</NavLink>
          <NavLink to="/setup/local" className={cls} onClick={close}>Local</NavLink>
          <NavLink to="/setup/online" className={cls} onClick={close}>Online</NavLink>
          <button className="nav__link" onClick={() => { close(); openHowTo(); }}>How to play</button>
        </nav>
      </div>
    </header>
  );
}
