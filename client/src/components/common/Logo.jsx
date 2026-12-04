import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Ludo Arena home">
      <span className="logo__mark" aria-hidden="true"><i /><i /><i /><i /></span>
      <span className="logo__text">LUDO <b>ARENA</b></span>
    </Link>
  );
}
