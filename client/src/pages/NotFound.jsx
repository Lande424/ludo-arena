import Button from '../components/common/Button.jsx';

export default function NotFound() {
  return (
    <section className="setup card">
      <h1>Page not found</h1>
      <p className="setup__sub">That page doesn’t exist.</p>
      <Button to="/">Back home</Button>
    </section>
  );
}
