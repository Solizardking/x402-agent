#!/usr/bin/env node

/**
 * ██╗  ██╗██╗  ██╗ ██████╗ ██████╗ 
 * ╚██╗██╔╝██║  ██║██╔═████╗╚════██╗
 *  ╚███╔╝ ███████║██║██╔██║ █████╔╝
 *  ██╔██╗ ╚════██║████╔╝██║██╔═══╝ 
 * ██╔╝ ██╗    ██║╚██████╔╝███████╗
 * ╚═╝  ╚═╝    ╚═╝ ╚═════╝ ╚══════╝
 * 
 * X402 Agent CLI - Solana AI Agentic Protocol
 */

const path = require('path');

// Ensure we load from the project root
const projectRoot = path.resolve(__dirname, '..');
process.chdir(projectRoot);
require('dotenv').config({ path: path.join(projectRoot, '.env') });

// ═══════════════════════════════════════════
// ANSI Color & Style Helpers
// ═══════════════════════════════════════════
const ESC = '\x1b[';
const RESET = `${ESC}0m`;
const BOLD = `${ESC}1m`;
const DIM = `${ESC}2m`;
const ITALIC = `${ESC}3m`;
const UNDERLINE = `${ESC}4m`;
const BLINK = `${ESC}5m`;

// 256-color helpers
const fg = (n) => `${ESC}38;5;${n}m`;
const bg = (n) => `${ESC}48;5;${n}m`;

// RGB helpers  
const fgRGB = (r, g, b) => `${ESC}38;2;${r};${g};${b}m`;
const bgRGB = (r, g, b) => `${ESC}48;2;${r};${g};${b}m`;

// Gradient palettes
const CYBER_GRADIENT = [
  fgRGB(0, 255, 136),    // Neon green
  fgRGB(0, 230, 150),
  fgRGB(0, 200, 180),
  fgRGB(0, 180, 220),
  fgRGB(0, 150, 255),    // Cyan
  fgRGB(50, 120, 255),
  fgRGB(100, 80, 255),   // Purple
  fgRGB(150, 50, 255),
  fgRGB(200, 0, 255),    // Magenta
];

const FIRE_GRADIENT = [
  fgRGB(255, 50, 0),
  fgRGB(255, 100, 0),
  fgRGB(255, 150, 0),
  fgRGB(255, 200, 0),
  fgRGB(255, 255, 0),
  fgRGB(255, 200, 0),
  fgRGB(255, 150, 0),
  fgRGB(255, 100, 0),
  fgRGB(255, 50, 0),
];

const SOLANA_GRADIENT = [
  fgRGB(0, 255, 163),   // Solana green
  fgRGB(50, 200, 200),
  fgRGB(100, 150, 240),
  fgRGB(150, 100, 255),
  fgRGB(180, 50, 255),  // Solana purple
  fgRGB(200, 0, 230),
  fgRGB(220, 0, 200),
  fgRGB(255, 0, 170),
  fgRGB(255, 50, 130),
];

function gradientText(text, palette) {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const colorIndex = Math.floor((i / text.length) * palette.length);
    result += palette[Math.min(colorIndex, palette.length - 1)] + text[i];
  }
  return result + RESET;
}

function gradientLine(text, palette, offset = 0) {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const colorIndex = (i + offset) % palette.length;
    result += palette[colorIndex] + text[i];
  }
  return result + RESET;
}

// ═══════════════════════════════════════════
// ASCII Art Frames
// ═══════════════════════════════════════════
const LOGO_FRAMES = [
  // Frame 1: Dots forming
  [
    '  ·  ·   ·  ·  · · ·  · ·  ',
    '   · ·    ·  · ·   · ·    · ',
    '    · ·   · · · · ·   · ·   ',
    '   · ·     · · ·  ·  ·      ',
    '  ·  · ·   · · · · · · · ·  ',
    '   ·   ·    ·  ·   · · · ·  ',
  ],
  // Frame 2: Lines forming
  [
    '  _  _   _  _  __  __  ',
    '   \\ \\   | || |/ _ \\|_ \\',
    '    \\ \\  | || | | | | | |',
    '    / /  |__  | |_| | | |',
    '   / /      | |\\___/|__/ ',
    '  /_/       |_|     |___/',
  ],
  // Frame 3: Block characters
  [
    '  ▐▌  ▐▌▐▌  ▐▌ ▄▄▄▄  ▄▄▄▄  ',
    '   ▐▐▌▀ ▐▌  ▐▌▐▌  ▐▌    ▐▌ ',
    '    ▐▌  ▐▐▐▐▐▌▐▌  ▐▌ ▄▄▄▀  ',
    '   ▐▌▐▌    ▐▌ ▐▌  ▐▌▐▌     ',
    '  ▐▌  ▐▌   ▐▌  ▀▀▀▀ ▐▐▐▐▐▌ ',
  ],
  // Frame 4: Full logo
  [
    '  ██╗  ██╗██╗  ██╗ ██████╗ ██████╗  ',
    '  ╚██╗██╔╝██║  ██║██╔═████╗╚════██╗ ',
    '   ╚███╔╝ ███████║██║██╔██║ █████╔╝ ',
    '   ██╔██╗ ╚════██║████╔╝██║██╔═══╝  ',
    '  ██╔╝ ██╗    ██║╚██████╔╝███████╗  ',
    '  ╚═╝  ╚═╝    ╚═╝ ╚═════╝ ╚══════╝ ',
  ],
];

const SUBTITLE = '  ╔═══════════════════════════════════════╗';
const SUBTITLE2= '  ║  SOLANA AI AGENTIC PROTOCOL ENGINE    ║';
const SUBTITLE3= '  ╚═══════════════════════════════════════╝';

const MATRIX_CHARS = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘ░▒▓█▀▄';

// ═══════════════════════════════════════════
// Animation Engine
// ═══════════════════════════════════════════

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function clearScreen() {
  process.stdout.write(`${ESC}2J${ESC}H`);
}

function moveCursor(row, col) {
  process.stdout.write(`${ESC}${row};${col}H`);
}

function hideCursor() {
  process.stdout.write(`${ESC}?25l`);
}

function showCursor() {
  process.stdout.write(`${ESC}?25h`);
}

// Matrix rain effect
async function matrixRain(duration = 1500) {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  const drops = new Array(cols).fill(0).map(() => Math.floor(Math.random() * rows));
  const startTime = Date.now();
  
  clearScreen();
  hideCursor();
  
  while (Date.now() - startTime < duration) {
    for (let x = 0; x < cols; x++) {
      if (Math.random() > 0.92) {
        const char = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
        const y = drops[x];
        
        if (y < rows) {
          moveCursor(y + 1, x + 1);
          // Head is bright green
          process.stdout.write(fgRGB(0, 255, 136) + BOLD + char + RESET);
          
          // Fade trail
          if (y > 0) {
            moveCursor(y, x + 1);
            const trailChar = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
            process.stdout.write(fgRGB(0, 180, 80) + trailChar + RESET);
          }
          if (y > 2) {
            moveCursor(y - 1, x + 1);
            const dimChar = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
            process.stdout.write(fgRGB(0, 80, 40) + DIM + dimChar + RESET);
          }
        }
        
        drops[x]++;
        if (drops[x] > rows + 5) {
          drops[x] = 0;
        }
      }
    }
    await sleep(30);
  }
}

// Glitch effect on text
async function glitchText(lines, palette, iterations = 6) {
  const rows = process.stdout.rows || 24;
  const cols = process.stdout.columns || 80;
  const startRow = Math.floor((rows - lines.length) / 2) - 2;
  
  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const col = Math.floor((cols - line.length) / 2);
      moveCursor(startRow + i, col);
      
      if (iter < iterations - 1) {
        // Glitch: randomly offset and color-shift
        const offset = Math.floor(Math.random() * 4) - 2;
        let glitched = '';
        for (let c = 0; c < line.length; c++) {
          if (Math.random() > 0.7) {
            glitched += MATRIX_CHARS[Math.floor(Math.random() * 10)];
          } else {
            glitched += line[c];
          }
        }
        moveCursor(startRow + i, col + offset);
        process.stdout.write(gradientLine(glitched, palette, iter * 3));
      } else {
        // Final clean render
        process.stdout.write(gradientLine(line, palette, 0));
      }
    }
    await sleep(80);
  }
}

// Loading bar animation
async function loadingBar(label, steps, palette) {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  const barWidth = Math.min(40, cols - 20);
  const row = Math.floor(rows / 2) + 6;
  const col = Math.floor((cols - barWidth - 10) / 2);
  
  for (let i = 0; i <= steps; i++) {
    const progress = i / steps;
    const filled = Math.floor(progress * barWidth);
    const empty = barWidth - filled;
    
    moveCursor(row, col);
    
    let bar = '';
    for (let b = 0; b < filled; b++) {
      const colorIndex = Math.floor((b / barWidth) * palette.length);
      bar += palette[Math.min(colorIndex, palette.length - 1)] + '█';
    }
    bar += fgRGB(40, 40, 40) + '░'.repeat(empty) + RESET;
    
    const pct = Math.floor(progress * 100).toString().padStart(3, ' ');
    process.stdout.write(`  ${DIM}${label}${RESET} ${bar} ${BOLD}${fgRGB(0, 255, 136)}${pct}%${RESET}`);
    
    await sleep(25);
  }
}

// Typewriter effect
async function typewriter(text, row, color = fgRGB(0, 255, 136), speed = 20) {
  const cols = process.stdout.columns || 80;
  const col = Math.floor((cols - text.length) / 2);
  moveCursor(row, col);
  
  for (let i = 0; i < text.length; i++) {
    process.stdout.write(color + text[i] + RESET);
    if (text[i] !== ' ') await sleep(speed);
  }
}

// Scan line effect
async function scanLines(numLines = 3) {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  
  for (let scan = 0; scan < numLines; scan++) {
    for (let y = 1; y <= rows; y++) {
      moveCursor(y, 1);
      process.stdout.write(bgRGB(0, 30 + scan * 10, 15 + scan * 5) + ' '.repeat(cols) + RESET);
      await sleep(5);
      moveCursor(y, 1);
      process.stdout.write(`${ESC}2K`); // Clear line
    }
  }
}

// ═══════════════════════════════════════════
// Boot Sequence
// ═══════════════════════════════════════════
async function bootSequence() {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  
  hideCursor();
  
  // Phase 1: Matrix Rain
  await matrixRain(1200);
  
  // Phase 2: Scan lines clearing the matrix
  await scanLines(2);
  clearScreen();
  
  // Phase 3: Logo animation frames
  for (let f = 0; f < LOGO_FRAMES.length; f++) {
    clearScreen();
    const frame = LOGO_FRAMES[f];
    const startRow = Math.floor((rows - frame.length) / 2) - 3;
    
    for (let i = 0; i < frame.length; i++) {
      const col = Math.floor((cols - frame[i].length) / 2);
      moveCursor(startRow + i, col);
      
      if (f < 3) {
        process.stdout.write(gradientLine(frame[i], CYBER_GRADIENT, f * 5));
      } else {
        process.stdout.write(gradientLine(frame[i], SOLANA_GRADIENT, 0));
      }
    }
    
    await sleep(f < 3 ? 200 : 600);
  }
  
  // Phase 4: Glitch effect on final logo
  await glitchText(LOGO_FRAMES[3], FIRE_GRADIENT, 5);
  await sleep(200);
  
  // Final clean logo render with Solana gradient
  const finalFrame = LOGO_FRAMES[3];
  const startRow = Math.floor((rows - finalFrame.length) / 2) - 3;
  for (let i = 0; i < finalFrame.length; i++) {
    const col = Math.floor((cols - finalFrame[i].length) / 2);
    moveCursor(startRow + i, col);
    process.stdout.write(gradientLine(finalFrame[i], SOLANA_GRADIENT, 0));
  }
  
  // Phase 5: Subtitle box
  const subRow = startRow + finalFrame.length + 1;
  const subCol = Math.floor((cols - SUBTITLE.length) / 2);
  
  moveCursor(subRow, subCol);
  process.stdout.write(fgRGB(0, 200, 255) + SUBTITLE + RESET);
  await sleep(100);
  moveCursor(subRow + 1, subCol);
  process.stdout.write(fgRGB(0, 200, 255) + SUBTITLE2 + RESET);
  await sleep(100);
  moveCursor(subRow + 2, subCol);
  process.stdout.write(fgRGB(0, 200, 255) + SUBTITLE3 + RESET);
  
  // Phase 6: Loading systems
  await sleep(300);
  
  const systems = [
    { label: '⚡ Solana RPC  ', palette: SOLANA_GRADIENT },
    { label: '🧠 AI Engines  ', palette: CYBER_GRADIENT },
    { label: '🦅 Birdeye API ', palette: FIRE_GRADIENT },
    { label: '🍌 Nano Banana ', palette: SOLANA_GRADIENT },
  ];
  
  const loadRow = subRow + 4;
  
  for (let s = 0; s < systems.length; s++) {
    const sys = systems[s];
    const barWidth = Math.min(30, cols - 30);
    const sCol = Math.floor((cols - barWidth - 20) / 2);
    
    moveCursor(loadRow + s, sCol);
    process.stdout.write(`  ${DIM}${sys.label}${RESET} `);
    
    // Animate progress
    for (let p = 0; p <= 20; p++) {
      const pct = p / 20;
      const filled = Math.floor(pct * barWidth);
      const empty = barWidth - filled;
      
      let bar = '';
      for (let b = 0; b < filled; b++) {
        const ci = Math.floor((b / barWidth) * sys.palette.length);
        bar += sys.palette[Math.min(ci, sys.palette.length - 1)] + '█';
      }
      bar += fgRGB(30, 30, 30) + '░'.repeat(empty) + RESET;
      
      process.stdout.write(`\r`);
      moveCursor(loadRow + s, sCol);
      process.stdout.write(`  ${DIM}${sys.label}${RESET} ${bar} ${BOLD}${fgRGB(0, 255, 136)}${Math.floor(pct * 100).toString().padStart(3)}%${RESET}`);
      
      await sleep(15);
    }
    
    moveCursor(loadRow + s, sCol);
    let doneBar = '';
    for (let b = 0; b < barWidth; b++) {
      const ci = Math.floor((b / barWidth) * sys.palette.length);
      doneBar += sys.palette[Math.min(ci, sys.palette.length - 1)] + '█';
    }
    process.stdout.write(`  ${DIM}${sys.label}${RESET} ${doneBar} ${BOLD}${fgRGB(0, 255, 136)} ✓${RESET}`);
  }
  
  await sleep(400);
  
  // Phase 7: Ready message
  const readyRow = loadRow + systems.length + 2;
  await typewriter('▸ Systems online. Ready for commands.', readyRow, fgRGB(0, 255, 136), 25);
  await sleep(200);
  await typewriter('▸ Type "help" to see available commands.', readyRow + 1, fgRGB(0, 180, 255), 25);
  await sleep(400);
  
  showCursor();
  
  // Move cursor below the animation
  moveCursor(readyRow + 3, 1);
}

// ═══════════════════════════════════════════
// Status Line (static info after boot)
// ═══════════════════════════════════════════
function printStatusLine() {
  const hasGoogle = !!process.env.GOOGLE_API_KEY;
  const hasBirdeye = !!process.env.BIRDEYE_API_KEY;
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  const hasClaude = !!process.env.ANTHROPIC_API_KEY;
  const hasXAI = !!process.env.XAI_API_KEY;
  const hasSolana = !!process.env.SOLANA_RPC_URL || !!process.env.HELIUS_RPC_URL;
  
  const check = (ok) => ok ? `${fgRGB(0, 255, 136)}●${RESET}` : `${fgRGB(255, 50, 50)}○${RESET}`;
  
  console.log('');
  console.log(`  ${DIM}┌─────────────────────────────────────────────────┐${RESET}`);
  console.log(`  ${DIM}│${RESET} ${check(hasGoogle)} Gemini  ${check(hasClaude)} Claude  ${check(hasOpenAI)} OpenAI  ${check(hasXAI)} Grok   ${DIM}│${RESET}`);
  console.log(`  ${DIM}│${RESET} ${check(hasBirdeye)} Birdeye ${check(hasSolana)} Solana  ${check(hasGoogle)} Banana  ${check(true)} Ready  ${DIM}│${RESET}`);
  console.log(`  ${DIM}└─────────────────────────────────────────────────┘${RESET}`);
  console.log('');
}

// ═══════════════════════════════════════════
// CLI Argument Parsing
// ═══════════════════════════════════════════
const args = process.argv.slice(2);
const flags = {};
const positional = [];

for (const arg of args) {
  if (arg.startsWith('--')) {
    const [key, val] = arg.slice(2).split('=');
    flags[key] = val || true;
  } else if (arg.startsWith('-')) {
    flags[arg.slice(1)] = true;
  } else {
    positional.push(arg);
  }
}

// Handle --version
if (flags.version || flags.v) {
  console.log('x402 v2.0.0');
  process.exit(0);
}

// Handle --help
if (flags.help || flags.h) {
  console.log(`
${gradientText('  X402 Agent CLI', SOLANA_GRADIENT)}
  ${DIM}Solana AI Agentic Protocol Engine${RESET}

  ${BOLD}Usage:${RESET}
    x402                    Start interactive REPL
    x402 <command> [args]   Run a single command
    x402 --server           Start the HTTP API server
    x402 --no-animation     Skip the startup animation
    
  ${BOLD}Commands:${RESET}
    ask <question>          Ask the X402 agent a question
    price <token>           Get token price from Birdeye
    portfolio <address>     Get wallet portfolio
    trade <from> <to> <amt> Get swap quote
    image <prompt>          Generate image with Nano Banana
    trending                Show trending tokens
    holders                 Show X402 token holders
    status                  Show system status

  ${BOLD}Flags:${RESET}
    --server                Start HTTP API server
    --port=<port>           Custom port (default: 3000)
    --no-animation          Skip boot animation
    --no-color              Disable colors
    -v, --version           Show version
    -h, --help              Show this help
  `);
  process.exit(0);
}

// ═══════════════════════════════════════════
// Main Entry Point
// ═══════════════════════════════════════════
async function main() {
  try {
    // Server mode
    if (flags.server) {
      console.log(gradientText('  Starting X402 API Server...', SOLANA_GRADIENT));
      require('../src/index.js');
      return;
    }
    
    // Run boot animation (unless --no-animation)
    if (!flags['no-animation'] && !flags.q && process.stdout.isTTY) {
      await bootSequence();
    }
    
    printStatusLine();
    
    // If a command was passed, run it and exit
    if (positional.length > 0) {
      const { executeCommand } = require('../src/cli/commands');
      await executeCommand(positional[0], positional.slice(1), flags);
      process.exit(0);
    }
    
    // Start interactive REPL
    const { startREPL } = require('../src/cli');
    await startREPL();
    
  } catch (error) {
    showCursor();
    console.error(`\n  ${fgRGB(255, 50, 50)}✖ Fatal Error:${RESET} ${error.message}`);
    if (flags.debug) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  showCursor();
  console.log(`\n\n  ${gradientText('  ▸ X402 Agent signing off. Stay sovereign. ◆', SOLANA_GRADIENT)}\n`);
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  showCursor();
  console.error(`\n  ${fgRGB(255, 50, 50)}✖ Uncaught:${RESET} ${err.message}`);
  process.exit(1);
});

main();
