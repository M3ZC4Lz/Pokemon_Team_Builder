import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import TeamBuilder from './pages/TeamBuilder';
import Analysis from './pages/Analysis';
import AiAdvisor from './pages/AiAdvisor';
import SavedTeams from './pages/SavedTeams';
import Settings from './pages/Settings';
import Pokedex from './pages/Pokedex';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/team-builder" element={<TeamBuilder />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/ai-advisor" element={<AiAdvisor />} />
          <Route path="/saved-teams" element={<SavedTeams />} />
          <Route path="/settings" element={<Settings />} />
        <Route path="/pokedex" element={<Pokedex />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}