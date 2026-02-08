const fs = require('fs');
const path = require('path');

const heroines = ['minami', 'aoi', 'sakura'];
const colors = { minami: '#f5a623', aoi: '#4a90e2', sakura: '#e06f96' };

const dirs = [
  'assets/characters',
  'assets/scenes/minami',
  'assets/scenes/aoi',
  'assets/scenes/sakura'
];

// Ensure directories exist
dirs.forEach(dir => {
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Faces
heroines.forEach(h => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
    <rect width="300" height="300" fill="${colors[h]}" />
    <circle cx="150" cy="120" r="60" fill="rgba(255,255,255,0.3)" />
    <circle cx="150" cy="120" r="50" fill="white" opacity="0.8" />
    <text x="50%" y="80%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="32" fill="white">${h.toUpperCase()}</text>
  </svg>`;
  fs.writeFileSync(`assets/characters/${h}-face.svg`, svg);
  console.log(`Created assets/characters/${h}-face.svg`);
});

// Scenes (Day 1 - 30)
heroines.forEach(h => {
  for (let i = 1; i <= 30; i++) {
    const day = String(i).padStart(2, '0');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#333;stop-opacity:1" />
          <stop offset="100%" style="stop-color:${colors[h]};stop-opacity:0.4" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#grad)" />
      <text x="50%" y="40%" dominant-baseline="middle" text-anchor="middle" font-family="serif" font-weight="bold" font-size="48" fill="white" opacity="0.9">${h.toUpperCase()}</text>
      <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="white" opacity="0.7">DAY ${day}</text>
      <rect x="20" y="20" width="760" height="410" stroke="rgba(255,255,255,0.2)" stroke-width="2" fill="none" />
    </svg>`;
    fs.writeFileSync(`assets/scenes/${h}/day-${day}.svg`, svg);
  }
  console.log(`Created ${h} scenes (30 days)`);
});
