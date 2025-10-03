const fs = require('fs');
const os = require('os');
const path = require('path');

const RoadrunnerEngine = require('../roadrunner');

describe('RoadrunnerEngine', () => {
  let tempDir;

  beforeAll(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'roadrunner-test-'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('selects the highest scoring agent response and writes a log', async () => {
    const engine = new RoadrunnerEngine({ logDir: tempDir });
    engine.registerInput('input-1', 'Summarise meeting notes', { type: 'summary' });
    engine.registerAgentResponse('input-1', 'Blackbird', 'Provide plain English summary', 0.82);
    engine.registerAgentResponse('input-1', 'Snapdragon', 'Tag entries and archive', 0.76);

    const decision = await engine.evaluateResponses('input-1');

    expect(decision.status).toBe('selected');
    expect(decision.selectedAgent).toBe('Blackbird');
    expect(decision.selected).toBe('Provide plain English summary');

    const files = await fs.promises.readdir(tempDir);
    const decisionLog = files.find((file) => file.includes('input-1'));
    expect(decisionLog).toBeDefined();

    const loggedDecision = JSON.parse(await fs.promises.readFile(path.join(tempDir, decisionLog), 'utf8'));
    expect(loggedDecision.selectedAgent).toBe('Blackbird');
    expect(loggedDecision.logFile).toContain(decisionLog);
  });

  test('respects veto flags and halts evaluation', async () => {
    const engine = new RoadrunnerEngine({ logDir: tempDir });
    engine.registerInput('input-2', 'Deploy release candidate');
    engine.registerAgentResponse('input-2', 'Canary', 'Proceed with deployment', 0.9);
    engine.registerAgentResponse('input-2', 'Sentinel', 'Abort deployment pending checks', 0.4, ['veto']);

    const decision = await engine.evaluateResponses('input-2');

    expect(decision.status).toBe('veto');
    expect(decision.selectedAgent).toBeNull();
    expect(decision.justification).toContain('veto flag');
  });

  test('uses fallback responses when nothing meets the confidence threshold', async () => {
    const engine = new RoadrunnerEngine({ logDir: tempDir, minConfidence: 0.75, agentWeights: { Hedgehog: 1.1 } });
    engine.registerInput('input-3', 'Generate remediation plan');
    engine.registerAgentResponse('input-3', 'Hedgehog', 'Draft full remediation document', 0.6);
    engine.registerAgentResponse('input-3', 'FallbackFox', 'Return to manual triage checklist', 0.4, ['fallback']);

    const decision = await engine.evaluateResponses('input-3');

    expect(decision.status).toBe('fallback');
    expect(decision.selectedAgent).toBe('FallbackFox');
    expect(decision.evaluation.fallbackUsed).toBe(true);
  });
});
