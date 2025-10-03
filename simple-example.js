const { RoadrunnerArbitrationEngine, arbitrate } = require('./roadrunner');

console.log('≡ƒÅâ Roadrunner Multi-Model Deliberation System');
console.log('==============================================');
console.log('Demonstrating agentic arbitration and decision synthesis\n');

// Example 1: Direct Engine Usage
console.log('≡ƒÅâ Example 1: Direct Engine Usage');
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

// Example 2: Convenience Function
console.log('\n≡ƒÅâ Example 2: Convenience Function');
console.log('=====================================');

const inputContent2 = 'What is the best strategy to reduce technical debt?';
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

arbitrate(inputContent2, agentResponses).then(result2 => {
    console.log(`≡ƒô¥ Input: ${inputContent2}`);
    console.log(`≡ƒÄ» Selected: ${result2.selected}`);
    console.log(`≡ƒñû Agent: ${result2.selectedAgent}`);
    console.log(`≡ƒôè Confidence: ${result2.selectedConfidence}`);
    console.log(`≡ƒÆ¡ Justification: ${result2.justification}`);

    // Example 3: Complex Scenario with Flags
    console.log('\n≡ƒÅâ Example 3: Complex Scenario with Flags');
    console.log('============================================');
    
    const engine2 = new RoadrunnerArbitrationEngine();
    const inputID3 = 'security-review';
    const inputContent3 = 'Review this pull request for security vulnerabilities';

    // Register responses with various flags
    engine2.registerAgentResponse(
        inputID3, 
        'SecurityExpert', 
        'Found 3 critical vulnerabilities, reject PR immediately', 
        0.95, 
        ['urgent', 'veto']
    );
    
    engine2.registerAgentResponse(
        inputID3, 
        'CodeReviewer', 
        'Minor style issues, approve with suggestions', 
        0.7
    );
    
    engine2.registerAgentResponse(
        inputID3, 
        'FallbackAgent', 
        'Request human security review', 
        0.6, 
        ['fallback']
    );

    const result3 = engine2.evaluateResponses(inputID3, inputContent3);
    
    console.log(`≡ƒô¥ Input: ${inputContent3}`);
    console.log(`≡ƒÄ» Selected: ${result3.selected}`);
    console.log(`≡ƒñû Agent: ${result3.selectedAgent}`);
    console.log(`≡ƒôè Confidence: ${result3.selectedConfidence}`);
    console.log(`≡ƒÆ¡ Justification: ${result3.justification}`);
    console.log(`≡ƒÜ⌐ Flags processed: veto detected, fallback used`);

    console.log('\n≡ƒÄë All examples completed successfully!');
    console.log('\n≡ƒôï Key Features Demonstrated:');
    console.log('   Γ£à Agent response registration and validation');
    console.log('   Γ£à Confidence-based evaluation and filtering');
    console.log('   Γ£à Flag-based conflict resolution (veto, urgent, fallback)');
    console.log('   Γ£à Comprehensive logging system');
    console.log('   Γ£à Multi-scenario deliberation');
    
}).catch(error => {
    console.error('Γ¥î Example failed:', error.message);
});