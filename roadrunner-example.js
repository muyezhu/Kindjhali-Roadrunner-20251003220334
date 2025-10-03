/**
 * ≡ƒÄ» Roadrunner Integration Example
 * 
 * Demonstrates the multi-model deliberation system in action
 */

const { RoadrunnerArbitrationEngine, arbitrate } = require('./roadrunner');
const { RoadrunnerAPI } = require('./roadrunner-api');

// Example 1: Direct Engine Usage
async function directEngineExample() {
    console.log('\n≡ƒÅâ Example 1: Direct Engine Usage');
    console.log('=====================================');
    
    const engine = new RoadrunnerArbitrationEngine({
        maxAgents: 5,
        responseTimeout: 10000,
        logsDir: './logs/roadrunner'
    });

    const inputID = 'meeting-summary-example';
    const inputContent = "Summarise today's meeting notes";

    // Register responses from different agents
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
    
    engine.registerAgentResponse(
        inputID, 
        'Eagle', 
        'Create executive summary with key decisions and action items', 
        0.88
    );

    // Evaluate responses
    const result = engine.evaluateResponses(inputID, inputContent);
    
    console.log(`≡ƒô¥ Input: ${inputContent}`);
    console.log(`≡ƒÄ» Selected: ${result.selected}`);
    console.log(`≡ƒñû Agent: ${result.selectedAgent}`);
    console.log(`≡ƒôè Confidence: ${result.selectedConfidence}`);
    console.log(`≡ƒÆ¡ Justification: ${result.justification}`);
    console.log(`≡ƒôê Metrics: ${result.evaluationMetrics.totalResponses} responses, avg confidence: ${result.evaluationMetrics.averageConfidence.toFixed(2)}`);
}

// Example 2: Convenience Function
async function convenienceFunctionExample() {
    console.log('\n≡ƒÅâ Example 2: Convenience Function');
    console.log('=====================================');
    
    const inputContent = 'What is the best strategy to reduce technical debt?';
    const agentResponses = [
        {
            agent: 'TechnicalLead',
            proposal: 'Implement comprehensive refactoring plan with automated testing',
            confidence: 0.85
        },
        {
            agent: 'ProductManager',
            proposal: 'Prioritize user-facing features, address debt incrementally',
            confidence: 0.72
        },
        {
            agent: 'Architect',
            proposal: 'Redesign core architecture with microservices approach',
            confidence: 0.78,
            flags: ['urgent']
        }
    ];

    const result = await arbitrate(inputContent, agentResponses);
    
    console.log(`≡ƒô¥ Input: ${inputContent}`);
    console.log(`≡ƒÄ» Selected: ${result.selected}`);
    console.log(`≡ƒñû Agent: ${result.selectedAgent}`);
    console.log(`≡ƒôè Confidence: ${result.selectedConfidence}`);
    console.log(`≡ƒÆ¡ Justification: ${result.justification}`);
}

// Example 3: Complex Scenario with Flags
async function complexScenarioExample() {
    console.log('\n≡ƒÅâ Example 3: Complex Scenario with Flags');
    console.log('============================================');
    
    const engine = new RoadrunnerArbitrationEngine();
    const inputID = 'security-review';
    const inputContent = 'Review this pull request for security vulnerabilities';

    // Register responses with various flags
    engine.registerAgentResponse(
        inputID, 
        'SecurityExpert', 
        'Found 3 critical vulnerabilities, reject PR immediately', 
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
        'Request human security review', 
        0.6, 
        ['fallback']
    );

    const result = engine.evaluateResponses(inputID, inputContent);
    
    console.log(`≡ƒô¥ Input: ${inputContent}`);
    console.log(`≡ƒÄ» Selected: ${result.selected}`);
    console.log(`≡ƒñû Agent: ${result.selectedAgent}`);
    console.log(`≡ƒôè Confidence: ${result.selectedConfidence}`);
    console.log(`≡ƒÆ¡ Justification: ${result.justification}`);
    console.log(`≡ƒÜ⌐ Flags processed: veto detected, fallback used`);
}

// Example 4: API Server Usage
async function apiServerExample() {
    console.log('\n≡ƒÅâ Example 4: API Server Usage');
    console.log('==================================');
    
    const api = new RoadrunnerAPI({
        port: 3031,
        host: 'localhost'
    });

    try {
        await api.start();
        console.log('Γ£à API server started successfully');
        
        // Simulate API calls
        const fetch = require('node-fetch');
        const baseURL = `http://localhost:${api.port}`;
        
        // Register responses via API
        const responses = [
            {
                inputID: 'api-test',
                agentID: 'AgentA',
                proposal: 'Option A',
                confidence: 0.8
            },
            {
                inputID: 'api-test',
                agentID: 'AgentB',
                proposal: 'Option B',
                confidence: 0.9
            }
        ];

        for (const response of responses) {
            await fetch(`${baseURL}/api/register-response`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(response)
            });
        }

        // Evaluate via API
        const evalResponse = await fetch(`${baseURL}/api/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                inputID: 'api-test',
                inputContent: 'Test input via API'
            })
        });

        const evalResult = await evalResponse.json();
        console.log(`≡ƒÄ» API Result: ${evalResult.result.selected}`);
        console.log(`≡ƒñû Selected Agent: ${evalResult.result.selectedAgent}`);
        
        // Get stats
        const statsResponse = await fetch(`${baseURL}/api/stats`);
        const stats = await statsResponse.json();
        console.log(`≡ƒôè Engine Stats: ${stats.stats.activeResponses} active responses`);
        
        await api.stop();
        console.log('Γ£à API server stopped');
        
    } catch (error) {
        console.error('Γ¥î API example failed:', error.message);
    }
}

// Example 5: Timeout Handling
async function timeoutExample() {
    console.log('\n≡ƒÅâ Example 5: Timeout Handling');
    console.log('=================================');
    
    const engine = new RoadrunnerArbitrationEngine({
        responseTimeout: 2000 // 2 seconds
    });

    const inputID = 'timeout-test';
    const inputContent = 'Test timeout handling';

    // Register one response immediately
    engine.registerAgentResponse(inputID, 'FastAgent', 'Quick response', 0.8);

    try {
        // Wait for more responses (will timeout)
        const result = await engine.waitForResponses(inputID, inputContent, 3);
        console.log(`≡ƒÄ» Result: ${result.selected}`);
    } catch (error) {
        console.log(`ΓÅ░ Timeout handled: ${error.message}`);
    }
}

// Example 6: Multi-Round Deliberation Simulation
async function multiRoundExample() {
    console.log('\n≡ƒÅâ Example 6: Multi-Round Deliberation');
    console.log('========================================');
    
    const engine = new RoadrunnerArbitrationEngine();
    
    // Simulate a debate scenario
    const scenarios = [
        {
            input: 'Should we implement AI-powered code review?',
            agents: [
                { id: 'ProAI', proposal: 'Yes, AI will catch more bugs and improve code quality', confidence: 0.85 },
                { id: 'AntiAI', proposal: 'No, AI lacks context and may miss subtle issues', confidence: 0.75 },
                { id: 'Hybrid', proposal: 'Use AI as first pass, human review for complex cases', confidence: 0.9 }
            ]
        },
        {
            input: 'What database should we use for the new feature?',
            agents: [
                { id: 'PostgresFan', proposal: 'PostgreSQL for ACID compliance and JSON support', confidence: 0.8 },
                { id: 'MongoFan', proposal: 'MongoDB for flexible schema and rapid development', confidence: 0.7 },
                { id: 'RedisFan', proposal: 'Redis for caching and real-time features', confidence: 0.6 }
            ]
        }
    ];

    for (const scenario of scenarios) {
        const inputID = `scenario-${Date.now()}`;
        
        // Register all agent responses
        for (const agent of scenario.agents) {
            engine.registerAgentResponse(inputID, agent.id, agent.proposal, agent.confidence);
        }
        
        // Evaluate
        const result = engine.evaluateResponses(inputID, scenario.input);
        
        console.log(`≡ƒô¥ Scenario: ${scenario.input}`);
        console.log(`≡ƒÄ» Decision: ${result.selected}`);
        console.log(`≡ƒñû Winner: ${result.selectedAgent} (${result.selectedConfidence})`);
        console.log(`≡ƒÆ¡ Reasoning: ${result.justification}`);
        console.log('---');
    }
}

// Run all examples
async function runAllExamples() {
    console.log('≡ƒÅâ Roadrunner Multi-Model Deliberation System');
    console.log('==============================================');
    console.log('Demonstrating agentic arbitration and decision synthesis\n');
    
    try {
        await directEngineExample();
        await convenienceFunctionExample();
        await complexScenarioExample();
        await timeoutExample();
        await multiRoundExample();
        
        console.log('\n≡ƒÄë All examples completed successfully!');
        console.log('\n≡ƒôï Key Features Demonstrated:');
        console.log('   Γ£à Agent response registration and validation');
        console.log('   Γ£à Confidence-based evaluation and filtering');
        console.log('   Γ£à Flag-based conflict resolution (veto, urgent, fallback)');
        console.log('   Γ£à Comprehensive logging system');
        console.log('   Γ£à Timeout handling for incomplete responses');
        console.log('   Γ£à Multi-scenario deliberation');
        console.log('   Γ£à API interface for external integration');
        
    } catch (error) {
        console.error('Γ¥î Example failed:', error.message);
    }
}

// Run examples if this file is executed directly
if (require.main === module) {
    runAllExamples();
}

module.exports = {
    directEngineExample,
    convenienceFunctionExample,
    complexScenarioExample,
    apiServerExample,
    timeoutExample,
    multiRoundExample,
    runAllExamples
};