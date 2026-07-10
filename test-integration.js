#!/usr/bin/env node
'use strict';

const x402 = require('./lib/index.js');

let passed = 0, failed = 0;

function ok(name, cond) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}`); }
}

console.log('\n═══ Hedge Persona + Knowledge Integration Tests ═══\n');

// ─── Test 1: Persona Manifest ───────────────
console.log('Test 1: Persona Manifest');
try {
  const manifest = x402.personas.getManifest();
  ok('manifest has 5 personas', manifest.personaCount === 5);
  ok('all 5 present', manifest.present === 5);
  ok('no missing', manifest.missing.length === 0);
  ok('has persona list', manifest.personas.length === 5);
} catch (e) { ok('persona manifest loads', false); console.log('  ERROR:', e.message); }

// ─── Test 2: Load Individual Persona ─────────
console.log('\nTest 2: Load Individual Persona');
try {
  const vc = x402.personas.loadPersona('valueclaw');
  ok('valueclaw name', vc.name === 'ValueClaw');
  ok('has greeting', vc.greeting.length > 0);
  ok('has traits', vc.traits.length > 0);
  ok('has beliefs', vc.beliefs.length > 0);
  ok('has sha256', vc.sha256.length === 64);
  ok('has bio array', Array.isArray(vc.bio) && vc.bio.length > 0);
} catch (e) { ok('persona loads', false); console.log('  ERROR:', e.message); }

// ─── Test 3: Persona Prompt ──────────────────
console.log('\nTest 3: Persona Prompt Generation');
try {
  const prompt = x402.personas.getPersonaPrompt('soltoshi', { maxChars: 500 });
  ok('prompt is string', typeof prompt === 'string');
  ok('prompt has content', prompt.length > 50);
  ok('prompt mentions role', prompt.includes('Role:'));
} catch (e) { ok('persona prompt works', false); console.log('  ERROR:', e.message); }

// ─── Test 4: All Persona Prompts ─────────────
console.log('\nTest 4: All Persona Prompts (Council Mode)');
try {
  const all = x402.personas.getAllPersonaPrompts({ maxChars: 5000 });
  ok('combined prompt is string', typeof all === 'string');
  ok('has multiple personas', all.includes('==='));
  ok('mentions ValueClaw', all.includes('ValueClaw'));
  ok('mentions ActivistPinch', all.includes('ActivistPinch'));
} catch (e) { ok('all persona prompts work', false); console.log('  ERROR:', e.message); }

// ─── Test 5: Persona Selection ───────────────
console.log('\nTest 5: Persona Selection');
try {
  const governance = x402.personas.selectPersona('analyze the governance proposal');
  ok('governance → activistpinch', governance?.id === 'activistpinch');

  const quant = x402.personas.selectPersona('run quantitative backtest model');
  ok('quant → latticeclaw', quant?.id === 'latticeclaw');

  const value = x402.personas.selectPersona('check margin of safety and NCAV');
  ok('value → valueclaw', value?.id === 'valueclaw');

  const nomatch = x402.personas.selectPersona('random unrelated task');
  ok('no match → null', nomatch === null);
} catch (e) { ok('persona selection works', false); console.log('  ERROR:', e.message); }

// ─── Test 6: Knowledge Manifest ──────────────
console.log('\nTest 6: Knowledge Manifest');
try {
  const m = x402.knowledge.getManifest();
  ok('has 7 collections', m.jsonlCount === 7);
  ok('all collections present', m.jsonlPresent === 7);
  ok('has 10 docs', m.mdCount === 10);
  ok('all docs present', m.mdPresent === 10);
  ok('has total entries > 0', m.totalEntries > 0);
  ok('has total bytes > 0', m.totalBytes > 0);
} catch (e) { ok('knowledge manifest loads', false); console.log('  ERROR:', e.message); }

// ─── Test 7: Knowledge Search ────────────────
console.log('\nTest 7: Knowledge Search');
try {
  const results = x402.knowledge.searchFacts('solana', { limit: 5 });
  ok('search returns results', results.length > 0);
  ok('results have collection field', results[0].collection !== undefined);
} catch (e) { ok('knowledge search works', false); console.log('  ERROR:', e.message); }

// ─── Test 8: Knowledge Doc Loading ───────────
console.log('\nTest 8: Knowledge Doc Loading');
try {
  const doc = x402.knowledge.getDoc('clawd-character', { maxChars: 1000 });
  ok('doc has markdown', typeof doc.markdown === 'string');
  ok('doc has sha256', doc.sha256.length === 64);
  ok('doc respects maxChars', doc.markdown.length <= 1100);
} catch (e) { ok('knowledge doc loads', false); console.log('  ERROR:', e.message); }

// ─── Test 9: Knowledge Prompt Context ────────
console.log('\nTest 9: Knowledge Prompt Context');
try {
  const ctx = x402.knowledge.getPromptContext({ maxChars: 2000, minConfidence: 'high' });
  ok('context is string', typeof ctx === 'string');
  ok('context has content', ctx.length > 50);
} catch (e) { ok('knowledge prompt context works', false); console.log('  ERROR:', e.message); }

// ─── Test 10: BaseAgent + Persona ────────────
console.log('\nTest 10: BaseAgent with Persona + Knowledge');
try {
  const BaseAgent = require('./src/agents/base-agent');
  const agent = new BaseAgent('TestAgent', 'test', ['analysis']);
  agent.setPersona('moatmaw').setKnowledge(true);
  ok('persona context present', agent.getPersonaContext().length > 0);
  ok('knowledge context present', agent.getKnowledgeContext().length > 0);
  ok('persona context mentions MoatMaw', agent.getPersonaContext().includes('MoatMaw'));

  const plainAgent = new BaseAgent('Plain', 'test');
  ok('no persona → empty context', plainAgent.getPersonaContext() === '');
  ok('no knowledge → empty context', plainAgent.getKnowledgeContext() === '');
} catch (e) { ok('base agent persona works', false); console.log('  ERROR:', e.message); }

// ─── Test 11: CLI Commands ───────────────────
console.log('\nTest 11: CLI Commands Exist');
try {
  const { commands } = x402.cli;
  ok('has personas cmd', !!commands.personas);
  ok('has persona cmd', !!commands.persona);
  ok('has hedge cmd', !!commands.hedge);
  ok('has knowledge cmd', !!commands.knowledge);
  ok('has kb cmd', !!commands.kb);
  ok('has facts cmd', !!commands.facts);
  ok('personas category correct', commands.personas.category === 'personas');
  ok('knowledge category correct', commands.knowledge.category === 'knowledge');
} catch (e) { ok('CLI commands exist', false); console.log('  ERROR:', e.message); }

// ─── Test 12: CLI Command Execution ──────────
console.log('\nTest 12: CLI Command Execution');
(async () => {
  try {
    const { executeCommand } = x402.cli;
    const personaResult = await executeCommand('persona', ['latticeclaw']);
    ok('persona command executes', personaResult.name === 'LatticeClaw');

    const personasResult = await executeCommand('personas', []);
    ok('personas command returns manifest', personasResult.personaCount === 5);

    const kbResult = await executeCommand('knowledge', []);
    ok('knowledge command returns manifest', kbResult.jsonlCount === 7);

    const factsResult = await executeCommand('facts', ['solana', '3']);
    ok('facts command returns results', Array.isArray(factsResult));
  } catch (e) { ok('CLI execution works', false); console.log('  ERROR:', e.message); }

  // ─── Summary ────────────────────────────────
  console.log(`\n═══ Results: ${passed} passed, ${failed} failed ═══`);
  if (failed === 0) {
    console.log('✅ ALL TESTS PASSED\n');
    process.exit(0);
  } else {
    console.log(`❌ ${failed} TESTS FAILED\n`);
    process.exit(1);
  }
})();