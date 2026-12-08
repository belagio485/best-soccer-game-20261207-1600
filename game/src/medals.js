// medals.js — 60 medals. One job: what a great match earns, and checking it.
// A medal is { id, name, desc, test(stats) }. Stats come from the match
// record in world.js; career counters live in localStorage (guarded).
export const MEDALS = [
  { id: 'first-goal', name: 'First Blood', desc: 'Score your first goal', test: (s) => s.goalsFor >= 1 },
  { id: 'brace', name: 'Brace Yourself', desc: 'Score 2 in one match', test: (s) => s.goalsFor >= 2 },
  { id: 'hattrick', name: 'Hat-Trick Hero', desc: 'Score 3 in one match', test: (s) => s.goalsFor >= 3 },
  { id: 'fourmidable', name: 'Fourmidable', desc: 'Score 4 in one match', test: (s) => s.goalsFor >= 4 },
  { id: 'five-star', name: 'Five Star', desc: 'Score 5 in one match', test: (s) => s.goalsFor >= 5 },
  { id: 'clean-sheet', name: 'Clean Sheet', desc: 'Concede nothing', test: (s) => s.goalsAgainst === 0 && s.played },
  { id: 'win', name: 'Three Points', desc: 'Win a match', test: (s) => s.goalsFor > s.goalsAgainst },
  { id: 'big-win', name: 'Rout Master', desc: 'Win by 3 or more', test: (s) => s.goalsFor - s.goalsAgainst >= 3 },
  { id: 'comeback-win', name: 'Comeback Kings', desc: 'Win after trailing 2-0', test: (s) => s.wasDownTwo && s.goalsFor > s.goalsAgainst },
  { id: 'golden-goal', name: 'Golden Touch', desc: 'Win a Golden Goal match', test: (s) => s.mode === 'golden' && s.goalsFor > s.goalsAgainst },
  { id: 'cup-hero', name: 'Cup Hero', desc: 'Lift the Cup Final', test: (s) => s.mode === 'cup' && s.goalsFor > s.goalsAgainst },
  { id: 'derby-win', name: 'Derby Delight', desc: 'Win the Derby', test: (s) => s.mode === 'derby' && s.goalsFor > s.goalsAgainst },
  { id: 'rain-win', name: 'Rain Dancer', desc: 'Win a rainy night match', test: (s) => s.mode === 'rain' && s.goalsFor > s.goalsAgainst },
  { id: 'training-ace', name: 'Training Ace', desc: 'Score 5 in Training', test: (s) => s.mode === 'training' && s.goalsFor >= 5 },
  { id: 'attack-10', name: 'Attack Machine', desc: 'Score 10 in Time Attack', test: (s) => s.mode === 'attack' && s.goalsFor >= 10 },
  { id: 'pass-10', name: 'Pass Master', desc: 'Complete 10 passes', test: (s) => s.passes >= 10 },
  { id: 'pass-25', name: 'Tiki-Taka', desc: 'Complete 25 passes', test: (s) => s.passes >= 25 },
  { id: 'pass-50', name: 'Metronome', desc: 'Complete 50 passes', test: (s) => s.passes >= 50 },
  { id: 'through-5', name: 'Threader', desc: '5 through balls completed', test: (s) => s.throughBalls >= 5 },
  { id: 'through-10', name: 'Lock Picker', desc: '10 through balls completed', test: (s) => s.throughBalls >= 10 },
  { id: 'shots-10', name: 'Trigger Happy', desc: 'Take 10 shots', test: (s) => s.shots >= 10 },
  { id: 'shots-20', name: 'Shot Machine', desc: 'Take 20 shots', test: (s) => s.shots >= 20 },
  { id: 'accuracy', name: 'Dead Eye', desc: 'Half your shots on target', test: (s) => s.shots >= 6 && s.shotsOnTarget * 2 >= s.shots },
  { id: 'tackle-5', name: 'Ball Winner', desc: 'Win 5 tackles', test: (s) => s.tackles >= 5 },
  { id: 'tackle-12', name: 'The Wall', desc: 'Win 12 tackles', test: (s) => s.tackles >= 12 },
  { id: 'sprint-300', name: 'Sprinter', desc: 'Sprint 300 metres', test: (s) => s.sprintMetres >= 300 },
  { id: 'sprint-800', name: 'Marathon Man', desc: 'Sprint 800 metres', test: (s) => s.sprintMetres >= 800 },
  { id: 'stamina-keeper', name: 'Engine Room', desc: 'Finish with stamina above 60', test: (s) => s.played && s.finalStamina >= 60 },
  { id: 'possession-60', name: 'Keep Ball', desc: 'Hold 60% possession', test: (s) => s.possession >= 60 },
  { id: 'possession-75', name: 'Total Control', desc: 'Hold 75% possession', test: (s) => s.possession >= 75 },
  { id: 'early-goal', name: 'Fast Starter', desc: 'Score in the first 10 minutes', test: (s) => s.firstGoalMinute <= 10 },
  { id: 'late-goal', name: 'Late Show', desc: 'Score after the 80th minute', test: (s) => s.lastGoalMinute >= 80 },
  { id: 'last-kick', name: 'Last Kick', desc: 'Score in the final minute', test: (s) => s.lastGoalMinute >= 89 },
  { id: 'long-range', name: 'Thunderbolt', desc: 'Score from beyond 30 metres', test: (s) => s.longestGoal >= 30 },
  { id: 'world-class-win', name: 'Giant Killer', desc: 'Beat World Class', test: (s) => s.difficulty === 'world' && s.goalsFor > s.goalsAgainst },
  { id: 'pro-win', name: 'Pro Beater', desc: 'Beat Professional', test: (s) => s.difficulty === 'pro' && s.goalsFor > s.goalsAgainst },
  { id: 'sunday-win', name: 'Sunday Best', desc: 'Win on Sunday League', test: (s) => s.difficulty === 'sunday' && s.goalsFor > s.goalsAgainst },
  { id: 'shutout-attack', name: 'Fort Knox', desc: 'Win 3-0 or better', test: (s) => s.goalsFor >= 3 && s.goalsAgainst === 0 },
  { id: 'draw-fighter', name: 'Never Beaten', desc: 'Avoid defeat', test: (s) => s.goalsFor >= s.goalsAgainst },
  { id: 'one-touch', name: 'One Touch', desc: 'Score within 3 seconds of a pass', test: (s) => s.fastestPassToGoal <= 3 && s.fastestPassToGoal > 0 },
  { id: 'team-goal', name: 'Team Goal', desc: 'Score after 5+ passes in the move', test: (s) => s.bestMovePasses >= 5 },
  { id: 'solo-run', name: 'Solo Run', desc: 'Dribble 40 metres then score', test: (s) => s.longestDribbleGoal >= 40 },
  { id: 'rebound', name: 'Poacher', desc: 'Score a rebound', test: (s) => s.reboundGoals >= 1 },
  { id: 'counter', name: 'Counter Punch', desc: 'Score within 8 seconds of winning it back', test: (s) => s.counterGoals >= 1 },
  { id: 'gk-beater', name: 'Keeper Beater', desc: 'Beat the keeper from outside the box', test: (s) => s.outsideBoxGoals >= 1 },
  { id: 'chip', name: 'Delicate Chip', desc: 'Score with a chipped shot', test: (s) => s.chippedGoals >= 1 },
  { id: 'volley', name: 'Sweet Volley', desc: 'Score first time off a pass', test: (s) => s.volleyGoals >= 1 },
  { id: 'header', name: 'Head Boy', desc: 'Score with your head', test: (s) => s.headerGoals >= 1 },
  { id: 'snow-win', name: 'Snow Plough', desc: 'Win on a snow pitch', test: (s) => s.pitch === 'snow' && s.goalsFor > s.goalsAgainst },
  { id: 'desert-win', name: 'Desert Storm', desc: 'Win on desert dust', test: (s) => s.pitch === 'desert' && s.goalsFor > s.goalsAgainst },
  { id: 'street-win', name: 'Street King', desc: 'Win on the street court', test: (s) => s.pitch === 'street' && s.goalsFor > s.goalsAgainst },
  { id: 'floodlit-win', name: 'Under Lights', desc: 'Win under floodlights', test: (s) => s.pitch === 'floodlit' && s.goalsFor > s.goalsAgainst },
  { id: 'all-modes', name: 'Grand Tour', desc: 'Play all 8 modes (career)', test: (s) => s.careerModesPlayed >= 8 },
  { id: 'all-leagues', name: 'Globe Trotter', desc: 'Play in 6 leagues (career)', test: (s) => s.careerLeaguesPlayed >= 6 },
  { id: 'ten-matches', name: 'Regular', desc: 'Play 10 matches (career)', test: (s) => s.careerMatches >= 10 },
  { id: 'fifty-goals', name: 'Century Hunter', desc: 'Score 50 career goals', test: (s) => s.careerGoals >= 50 },
  { id: 'hundred-passes', name: 'Passing Century', desc: '100 career passes', test: (s) => s.careerPasses >= 100 },
  { id: 'ironman', name: 'Ironman', desc: 'Play 5 matches without conceding', test: (s) => s.careerCleanSheetStreak >= 5 },
  { id: 'streak-3', name: 'Winning Run', desc: 'Win 3 in a row (career)', test: (s) => s.careerWinStreak >= 3 },
  { id: 'legend', name: 'Club Legend', desc: 'Score 100 career goals', test: (s) => s.careerGoals >= 100 },
];

export function checkMedals(stats) {
  return MEDALS.filter((m) => {
    try { return m.test(stats); } catch (e) { return false; }
  });
}

export function loadCareer() {
  const blank = { matches: 0, goals: 0, passes: 0, modesPlayed: [], leaguesPlayed: [], winStreak: 0, cleanSheetStreak: 0 };
  try {
    const raw = localStorage.getItem('tbk-career');
    if (!raw) return blank;
    return { ...blank, ...JSON.parse(raw) };
  } catch (e) { return blank; }
}

export function saveCareer(career) {
  try { localStorage.setItem('tbk-career', JSON.stringify(career)); } catch (e) { /* hosted or private mode */ }
}
