import { Routes, Route } from 'react-router-dom';
import Navbar from './components/common/Navbar.jsx';
import Footer from './components/common/Footer.jsx';
import HowToPlayModal from './components/common/HowToPlayModal.jsx';
import Home from './pages/Home.jsx';
import Setup from './pages/Setup.jsx';
import Lobby from './pages/Lobby.jsx';
import Game from './pages/Game.jsx';
import OnlineGame from './pages/OnlineGame.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="app__main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/setup/:mode" element={<Setup />} />
          <Route path="/lobby/:code" element={<Lobby />} />
          <Route path="/game/local" element={<Game />} />
          <Route path="/game/online/:code" element={<OnlineGame />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <HowToPlayModal />
    </div>
  );
}
