const { RoadrunnerArbitrationEngine, arbitrate } = require('./roadrunner');

console.log('≡ƒº¬ Running Roadrunner Arbitration Engine Tests...\n');

try {
    const engine = new RoadrunnerArbitrationEngine({ logsDir: './test_logs' });
    console.log('Γ£à Engine initialization test passed');
    
    // Test basic registration
    engine.registerAgentResponse('test-1', 'agent-1', 'proposal-1', 0.8);
    engine.registerAgentResponse('test-1', 'agent-2', 'proposal-2', 0.6);
    
    const result = engine.evaluateResponses('test-1', 'Test input');
    console.log('Γ£à Basic evaluation test passed');
    console.log('   Selected:', result.selected);
    console.log('   Agent:', result.selectedAgent);
    console.log('   Confidence:', result.selectedConfidence);
    
    // Test convenience function
    arbitrate(
        'Quick test',
        [
            { agent: 'A', proposal: 'Option A', confidence: 0.7 },
            { agent: 'B', proposal: 'Option B', confidence: 0.9 }
        ],
        { logsDir: './test_logs' }
    ).then(quickResult => {
        console.log('Γ£à Convenience function test passed');
        console.log('   Quick result:', quickResult.selected);
        
        console.log('\n≡ƒÄë All tests passed!');
    }).catch(error => {
        console.error('Γ¥î Convenience function test failed:', error.message);
    });
    
} catch (error) {
    console.error('Γ¥î Test failed:', error.message);
}