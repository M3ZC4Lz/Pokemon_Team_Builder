import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../pages/Dashboard';
import TeamBuilder from '../pages/TeamBuilder';
import Analysis from '../pages/Analysis';
import AiAdvisor from '../pages/AiAdvisor';
import SavedTeams from '../pages/SavedTeams';
import Settings from '../pages/Settings';
import Pokedex from '../pages/Pokedex';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ([]),
    text: async () => '',
  })) as any);
});

const cases = [
  { Comp: Dashboard, heading: 'Welcome, Trainer!' },
  { Comp: TeamBuilder, heading: 'Create Team' },
  { Comp: Analysis, heading: 'Team Analysis' },
  { Comp: AiAdvisor, heading: 'AI Advisor' },
  { Comp: SavedTeams, heading: 'Saved Teams' },
  { Comp: Settings, heading: 'Settings' },
  { Comp: Pokedex, heading: 'Pokédex' },
];

describe('smoke: main pages load', () => {
  for (const c of cases) {
    it(`renders ${c.Comp.name}`, async () => {
      render(
        <MemoryRouter>
          <c.Comp />
        </MemoryRouter>,
      );
      expect(await screen.findByText(c.heading)).toBeTruthy();
    });
  }
});