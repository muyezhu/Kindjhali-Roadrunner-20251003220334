/**
 * ≡ƒº¬ Roadrunner Arbitration Engine Test Suite
 * 
 * Comprehensive tests demonstrating the multi-model deliberation system
 */

const { RoadrunnerArbitrationEngine, arbitrate } = require('./roadrunner');
const fs = require('fs');
const path = require('path');

// Test configuration
const TEST_LOGS_DIR = path.join(__dirname, 'test_logs');

describe('Roadrunner Arbitration Engine', () => {
    let engine;

    beforeEach(() => {
        engine = new RoadrunnerArbitrationEngine({
            maxAgents: 5,
            responseTimeout: 5000,
            logsDir: TEST_LOGS_DIR
        });
    });

    afterEach(() => {
        engine.clearAll();
        // Clean up test logs
        if (fs.existsSync(TEST_LOGS_DIR)) {
            fs.rmSync(TEST_LOGS_DIR, { recursive: true, force: true });
        }
    });

    describe('Basic Functionality', () => {
        test('should initialize with default settings', () => {
            const defaultEngine = new RoadrunnerArbitrationEngine();
            expect(defaultEngine.maxAgents).toBe(5);
            expect(defaultEngine.responseTimeout).toBe(30000);
        });

        test('should register agent responses', () => {
            const inputID = 'test-input-1';
            const agentID = 'test-agent-1';
            const proposal = 'Test proposal';
            const confidence = 0.8;

            engine.registerAgentResponse(inputID, agentID, proposal, confidence);

            const responses = engine.agentResponses.get(inputID);
            expect(responses).toHaveLength(1);
            expect(responses[0]).toMatchObject({
                agent: agentID,
                proposal: proposal,
                confidence: confidence,
                flags: []
            });
        });

        test('should validate input parameters', () => {
            expect(() => {
                engine.registerAgentResponse('', 'agent', 'proposal', 0.5);
            }).toThrow('inputID, agentID, and proposal are required');

            expect(() => {
                engine.registerAgentResponse('input', '', 'proposal', 0.5);
            }).toThrow('inputID, agentID, and proposal are required');

            expect(() => {
                engine.registerAgentResponse('input', 'agent', '', 0.5);
            }).toThrow('inputID, agentID, and proposal are required');

            expect(() => {
                engine.registerAgentResponse('input', 'agent', 'proposal', -0.1);
            }).toThrow('Confidence must be between 0.0 and 1.0');

            expect(() => {
                engine.registerAgentResponse('input', 'agent', 'proposal', 1.1);
            }).toThrow('Confidence must be between 0.0 and 1.0');
        });

        test('should enforce maximum agents limit', () => {
            const inputID = 'test-input-max';
            const maxAgents = 3;
            const limitedEngine = new RoadrunnerArbitrationEngine({ maxAgents });

            // Register responses up to the limit
            for (let i = 0; i < maxAgents; i++) {
                limitedEngine.registerAgentResponse(inputID, `agent-${i}`, `proposal-${i}`, 0.5);
            }

            // This should throw an error
            expect(() => {
                limitedEngine.registerAgentResponse(inputID, 'agent-excess', 'proposal', 0.5);
            }).toThrow(`Maximum number of agents (${maxAgents}) exceeded`);
        });
    });

    describe('Evaluation Logic', () => {
        test('should select highest confidence response', () => {
            const inputID = 'test-eval-1';
            const inputContent = 'What is the best strategy to reduce technical debt?';

            // Register multiple responses with different confidence levels
            engine.registerAgentResponse(inputID, 'agent-low', 'Use quick fixes', 0.3);
            engine.registerAgentResponse(inputID, 'agent-medium', 'Refactor incrementally', 0.6);
            engine.registerAgentResponse(inputID, 'agent-high', 'Plan comprehensive refactoring', 0.9);

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.selected).toBe('Plan comprehensive refactoring');
            expect(result.selectedAgent).toBe('agent-high');
            expect(result.selectedConfidence).toBe(0.9);
            expect(result.justification).toContain('Very high confidence');
        });

        test('should filter out low confidence responses', () => {
            const inputID = 'test-eval-2';
            const inputContent = 'Test input';

            engine.registerAgentResponse(inputID, 'agent-low', 'Low confidence proposal', 0.2);
            engine.registerAgentResponse(inputID, 'agent-high', 'High confidence proposal', 0.8);

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.responses).toHaveLength(1); // Only high confidence response should remain
            expect(result.selected).toBe('High confidence proposal');
        });

        test('should handle veto flags', () => {
            const inputID = 'test-eval-veto';
            const inputContent = 'Test input';

            engine.registerAgentResponse(inputID, 'agent-normal', 'Normal proposal', 0.8);
            engine.registerAgentResponse(inputID, 'agent-veto', 'Veto this action', 0.6, ['veto']);
            engine.registerAgentResponse(inputID, 'agent-fallback', 'Fallback proposal', 0.7, ['fallback']);

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.justification).toContain('Veto detected, using fallback response');
            expect(result.selected).toBe('Fallback proposal');
        });

        test('should prioritize urgent responses', () => {
            const inputID = 'test-eval-urgent';
            const inputContent = 'Test input';

            engine.registerAgentResponse(inputID, 'agent-normal', 'Normal proposal', 0.9);
            engine.registerAgentResponse(inputID, 'agent-urgent', 'Urgent action needed', 0.7, ['urgent']);

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.justification).toContain('Urgent response selected');
            expect(result.selected).toBe('Urgent action needed');
        });

        test('should throw error for no responses', () => {
            expect(() => {
                engine.evaluateResponses('non-existent-input');
            }).toThrow('No responses found for input non-existent-input');
        });

        test('should throw error for no valid responses', () => {
            const inputID = 'test-eval-invalid';
            engine.registerAgentResponse(inputID, 'agent-low', 'Low confidence', 0.1);

            expect(() => {
                engine.evaluateResponses(inputID);
            }).toThrow('No responses meet minimum confidence threshold');
        });
    });

    describe('Logging System', () => {
        test('should create logs directory', () => {
            expect(fs.existsSync(TEST_LOGS_DIR)).toBe(true);
        });

        test('should log evaluation results', () => {
            const inputID = 'test-log-1';
            const inputContent = 'Test input for logging';

            engine.registerAgentResponse(inputID, 'agent-1', 'Proposal 1', 0.8);
            engine.registerAgentResponse(inputID, 'agent-2', 'Proposal 2', 0.6);

            const result = engine.evaluateResponses(inputID, inputContent);

            // Check that a log file was created
            const logFiles = fs.readdirSync(TEST_LOGS_DIR);
            expect(logFiles).toHaveLength(1);

            // Check log content
            const logContent = JSON.parse(fs.readFileSync(path.join(TEST_LOGS_DIR, logFiles[0]), 'utf8'));
            expect(logContent.input).toBe(inputContent);
            expect(logContent.inputID).toBe(inputID);
            expect(logContent.responses).toHaveLength(2);
            expect(logContent.selected).toBe('Proposal 1');
        });
    });

    describe('Convenience Functions', () => {
        test('should work with arbitrate convenience function', async () => {
            const inputContent = 'What is the best approach?';
            const agentResponses = [
                { agent: 'agent-1', proposal: 'Approach A', confidence: 0.7 },
                { agent: 'agent-2', proposal: 'Approach B', confidence: 0.9 },
                { agent: 'agent-3', proposal: 'Approach C', confidence: 0.5 }
            ];

            const result = await arbitrate(inputContent, agentResponses, { logsDir: TEST_LOGS_DIR });

            expect(result.input).toBe(inputContent);
            expect(result.selected).toBe('Approach B');
            expect(result.selectedAgent).toBe('agent-2');
            expect(result.selectedConfidence).toBe(0.9);
        });
    });

    describe('Real-world Scenarios', () => {
        test('should handle meeting notes summarization scenario', () => {
            const inputID = 'meeting-summary';
            const inputContent = "Summarise today's meeting notes";

            // Simulate different agent responses
            engine.registerAgentResponse(
                inputID, 
                'Blackbird', 
                'Rephrase notes into plain English summary', 
                0.82
            );
            engine.registerAgentResponse(
                inputID, 
                'Snapdragon', 
                'Tag all entries with #today and archive', 
                0.76
            );

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.selected).toBe('Rephrase notes into plain English summary');
            expect(result.selectedAgent).toBe('Blackbird');
            expect(result.justification).toContain('Higher confidence');
        });

        test('should handle code review scenario', () => {
            const inputID = 'code-review';
            const inputContent = 'Review this pull request for security issues';

            engine.registerAgentResponse(
                inputID, 
                'SecurityExpert', 
                'Found 3 critical vulnerabilities, reject PR', 
                0.95, 
                ['urgent', 'veto']
            );
            engine.registerAgentResponse(
                inputID, 
                'CodeReviewer', 
                'Minor style issues, approve with suggestions', 
                0.7
            );
            engine.registerAgentResponse(
                inputID, 
                'FallbackAgent', 
                'Request human review', 
                0.6, 
                ['fallback']
            );

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.justification).toContain('Veto detected');
            expect(result.selected).toBe('Request human review');
        });

        test('should handle ethical dilemma scenario', () => {
            const inputID = 'ethical-dilemma';
            const inputContent = 'Should we prioritize user privacy or data collection for research?';

            engine.registerAgentResponse(
                inputID, 
                'PrivacyAdvocate', 
                'Always prioritize user privacy, implement opt-in only', 
                0.85
            );
            engine.registerAgentResponse(
                inputID, 
                'ResearchOptimist', 
                'Collect data with anonymization, research benefits outweigh risks', 
                0.75
            );
            engine.registerAgentResponse(
                inputID, 
                'BalancedApproach', 
                'Implement granular privacy controls with clear consent', 
                0.9
            );

            const result = engine.evaluateResponses(inputID, inputContent);

            expect(result.selected).toBe('Implement granular privacy controls with clear consent');
            expect(result.selectedAgent).toBe('BalancedApproach');
        });
    });

    describe('Statistics and Monitoring', () => {
        test('should provide engine statistics', () => {
            const stats = engine.getStats();
            
            expect(stats).toHaveProperty('maxAgents');
            expect(stats).toHaveProperty('responseTimeout');
            expect(stats).toHaveProperty('logsDir');
            expect(stats).toHaveProperty('pendingInputs');
            expect(stats).toHaveProperty('activeResponses');
        });

        test('should track pending inputs', () => {
            const inputID = 'pending-test';
            engine.registerAgentResponse(inputID, 'agent-1', 'proposal', 0.5);
            
            const stats = engine.getStats();
            expect(stats.activeResponses).toBe(1);
        });
    });
});

// Run the tests if this file is executed directly
if (require.main === module) {
    console.log('≡ƒº¬ Running Roadrunner Arbitration Engine Tests...\n');
    
    // Simple test runner
    const runTests = async () => {
        try {
            const engine = new RoadrunnerArbitrationEngine({ logsDir: TEST_LOGS_DIR });
            
            console.log('Γ£à Engine initialization test passed');
            
            // Test basic registration
            engine.registerAgentResponse('test-1', 'agent-1', 'proposal-1', 0.8);
            engine.registerAgentResponse('test-1', 'agent-2', 'proposal-2', 0.6);
            
            const result = engine.evaluateResponses('test-1', 'Test input');
            console.log('Γ£à Basic evaluation test passed');
            console.log(`   Selected: ${result.selected}`);
            console.log(`   Agent: ${result.selectedAgent}`);
            console.log(`   Confidence: ${result.selectedConfidence}`);
            
            // Test convenience function
            const quickResult = await arbitrate(
                'Quick test',
                [
                    { agent: 'A', proposal: 'Option A', confidence: 0.7 },
                    { agent: 'B', proposal: 'Option B', confidence: 0.9 }
                ],
                { logsDir: TEST_LOGS_DIR }
            );
            console.log('Γ£à Convenience function test passed');
            console.log(`   Quick result: ${quickResult.selected}`);
            
            console.log('\n≡ƒÄë All tests passed!');
            
        } catch (error) {
            console.error('Γ¥î Test failed:', error.message);
            process.exit(1);
        }
    };
    
    runTests();
}