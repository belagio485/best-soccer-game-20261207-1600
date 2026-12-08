// clubs.js — 12 leagues x 4 clubs = 48 original clubs. One job: the teams.
// Every name, kit and rating here is invented for this game; no real club
// names, badges or colours are copied from commercial football.
export const LEAGUES = [
  { id: 'meridian', name: 'Meridian Premier', country: 'Meridia', clubs: [
    { name: 'Harbor City FC', short: 'HAR', color1: '#1e6fd9', color2: '#ffffff', rating: 88, formation: '1-2-1' },
    { name: 'Ember United', short: 'EMB', color1: '#d92b1e', color2: '#ffd23e', rating: 84, formation: '2-2' },
    { name: 'Northgate Rovers', short: 'NOR', color1: '#1e7a4c', color2: '#ffffff', rating: 79, formation: '2-1-1' },
    { name: 'Kingsway Athletic', short: 'KIN', color1: '#7a1ed9', color2: '#e8d5ff', rating: 76, formation: '1-1-2' },
  ]},
  { id: 'atlas', name: 'Atlas Championship', country: 'Atlas Coast', clubs: [
    { name: 'Cinder Town', short: 'CIN', color1: '#3a3a3a', color2: '#ff7a1e', rating: 82, formation: '2-2' },
    { name: 'Bluefin Mariners', short: 'BLU', color1: '#0e7c9e', color2: '#ffffff', rating: 80, formation: '1-2-1' },
    { name: 'Falconbridge FC', short: 'FAL', color1: '#b8860b', color2: '#1a1a1a', rating: 74, formation: '3-1' },
    { name: 'Dune Runners', short: 'DUN', color1: '#c98a2e', color2: '#2e1a05', rating: 71, formation: '1-3' },
  ]},
  { id: 'vostok', name: 'Vostok Superliga', country: 'Vostok', clubs: [
    { name: 'Ironworks Volga', short: 'IRO', color1: '#5a5a5a', color2: '#ff3b30', rating: 86, formation: '2-1-1' },
    { name: 'Snow Leopards', short: 'SNO', color1: '#e8e8e8', color2: '#1e6fd9', rating: 83, formation: '1-2-1' },
    { name: 'Red Star Zavod', short: 'ZAV', color1: '#a31621', color2: '#ffffff', rating: 78, formation: '2-2' },
    { name: 'Birchwood FC', short: 'BIR', color1: '#2e6b34', color2: '#ffd23e', rating: 72, formation: 'box' },
  ]},
  { id: 'solis', name: 'Solis La Liga', country: 'Solis', clubs: [
    { name: 'Real Amanecer', short: 'AMA', color1: '#f4f4f4', color2: '#d9a400', rating: 91, formation: '1-1-2' },
    { name: 'Costa Brava SC', short: 'COS', color1: '#d91e5b', color2: '#1e3a5f', rating: 87, formation: '1-2-1' },
    { name: 'Olive Grove FC', short: 'OLI', color1: '#3f7a2e', color2: '#ffffff', rating: 81, formation: '2-2' },
    { name: 'Porto Serena', short: 'SER', color1: '#1e5fd9', color2: '#ff7a1e', rating: 77, formation: '2-1-1' },
  ]},
  { id: 'kestrel', name: 'Kestrel Bundesliga', country: 'Kestrel', clubs: [
    { name: 'Schwarz Adler', short: 'ADL', color1: '#111111', color2: '#ffd23e', rating: 89, formation: '2-2' },
    { name: 'Rhein Works 09', short: 'RHE', color1: '#0e5aa8', color2: '#ffffff', rating: 85, formation: '1-2-1' },
    { name: 'Forest Wolves', short: 'WOL', color1: '#2e7a1e', color2: '#e8e8e8', rating: 80, formation: '3-1' },
    { name: 'Harbor Cranes', short: 'CRA', color1: '#7a1e2e', color2: '#ffffff', rating: 75, formation: '1-1-2' },
  ]},
  { id: 'lumen', name: 'Lumen Serie A', country: 'Lumen', clubs: [
    { name: 'Azzurra Napoli Nord', short: 'AZZ', color1: '#1e5fd9', color2: '#ffffff', rating: 90, formation: '1-2-1' },
    { name: 'Vecchia Signora', short: 'VEC', color1: '#1a1a1a', color2: '#ffffff', rating: 88, formation: '2-1-1' },
    { name: 'Rosso Milano', short: 'ROS', color1: '#c8102e', color2: '#111111', rating: 83, formation: '2-2' },
    { name: 'Laguna Venezia', short: 'LAG', color1: '#0e7c6e', color2: '#ffd23e', rating: 73, formation: 'box' },
  ]},
  { id: 'orion', name: 'Orion Ligue 1', country: 'Orion', clubs: [
    { name: 'Paris Etoile', short: 'ETO', color1: '#1e2a5f', color2: '#ff3b30', rating: 92, formation: '1-1-2' },
    { name: 'Marseille Bleu', short: 'MAR', color1: '#2a9df4', color2: '#ffffff', rating: 84, formation: '2-2' },
    { name: 'Lyon Dore', short: 'LYO', color1: '#d9a400', color2: '#1e3a5f', rating: 81, formation: '1-2-1' },
    { name: 'Bretagne Celtes', short: 'BRE', color1: '#1e7a4c', color2: '#111111', rating: 76, formation: 'sweep' },
  ]},
  { id: 'aurora', name: 'Aurora Eredivisie', country: 'Aurora', clubs: [
    { name: 'Ajax of the North', short: 'AJX', color1: '#ffffff', color2: '#d92b1e', rating: 87, formation: '1-2-1' },
    { name: 'Rotterdam Dockers', short: 'ROT', color1: '#1e6f3a', color2: '#ffffff', rating: 82, formation: '2-1-1' },
    { name: 'Tulip Town', short: 'TUL', color1: '#ff7ab8', color2: '#1a1a1a', rating: 78, formation: '2-2' },
    { name: 'Windmill FC', short: 'WIN', color1: '#ff7a1e', color2: '#1e3a5f', rating: 74, formation: '1-3' },
  ]},
  { id: 'samurai', name: 'Samurai J-League', country: 'Hinata', clubs: [
    { name: 'Tokyo Cranes', short: 'TOK', color1: '#1e3a8a', color2: '#ffffff', rating: 85, formation: '1-2-1' },
    { name: 'Osaka Blades', short: 'OSA', color1: '#d92b1e', color2: '#111111', rating: 82, formation: '2-2' },
    { name: 'Sakura Sendai', short: 'SAK', color1: '#ff8fb8', color2: '#ffffff', rating: 77, formation: '1-1-2' },
    { name: 'Mount Fuji FC', short: 'FUJ', color1: '#5b3a8a', color2: '#e8d5ff', rating: 72, formation: 'box' },
  ]},
  { id: 'samba', name: 'Samba Brasileirao', country: 'Verde', clubs: [
    { name: 'Rio Maracana', short: 'RIO', color1: '#ffd23e', color2: '#1e7a4c', rating: 90, formation: '1-1-2' },
    { name: 'Sao Paulo Verde', short: 'SAO', color1: '#1e7a2e', color2: '#ffffff', rating: 86, formation: '1-2-1' },
    { name: 'Bahia Waves', short: 'BAH', color1: '#0e7c9e', color2: '#ffd23e', rating: 79, formation: '2-1-1' },
    { name: 'Amazonia FC', short: 'AMA', color1: '#2e6b34', color2: '#ffd23e', rating: 70, formation: 'sweep' },
  ]},
  { id: 'pampas', name: 'Pampas Primera', country: 'Pampas', clubs: [
    { name: 'Buenos Aires Azul', short: 'BUE', color1: '#7ac8f4', color2: '#ffffff', rating: 88, formation: '1-2-1' },
    { name: 'River del Sur', short: 'RIV', color1: '#ffffff', color2: '#d92b1e', rating: 86, formation: '2-2' },
    { name: 'Cordoba Toros', short: 'COR', color1: '#8a2e1e', color2: '#ffd23e', rating: 78, formation: '3-1' },
    { name: 'Patagonia Sur', short: 'PAT', color1: '#3a5f8a', color2: '#ffffff', rating: 71, formation: '1-3' },
  ]},
  { id: 'sahara', name: 'Sahara Premier', country: 'Sahara', clubs: [
    { name: 'Cairo Falcons', short: 'CAI', color1: '#d92b1e', color2: '#ffd23e', rating: 84, formation: '1-2-1' },
    { name: 'Casablanca Blues', short: 'CAS', color1: '#1e5fd9', color2: '#ffffff', rating: 81, formation: '2-2' },
    { name: 'Lagos Thunder', short: 'LAG', color1: '#1e7a4c', color2: '#ffd23e', rating: 79, formation: '2-1-1' },
    { name: 'Atlas Lions FC', short: 'ATL', color1: '#c8102e', color2: '#1e7a4c', rating: 75, formation: 'box' },
  ]},
];

export const CLUBS = LEAGUES.flatMap((league) =>
  league.clubs.map((club) => ({ ...club, league: league.id, leagueName: league.name })),
);

export function clubByName(name) {
  return CLUBS.find((c) => c.name === name) || CLUBS[0];
}
export function randomClub(rng, exceptName) {
  const pool = CLUBS.filter((c) => c.name !== exceptName);
  return pool[Math.floor(rng.next() * pool.length)];
}
export function leagueById(id) {
  return LEAGUES.find((l) => l.id === id) || LEAGUES[0];
}
