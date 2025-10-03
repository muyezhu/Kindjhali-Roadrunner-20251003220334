/**
 * ≡ƒöù Roadrunner Integration Demo
 * 
 * Demonstrates how the standalone arbitration engine integrates with
 * the existing Roadrunner multi-model conference system
 */

const { RoadrunnerArbitrationEngine, arbitrate } = require('./roadrunner');

console.log('≡ƒöù Roadrunner Integration Demo');
console.log('===============================');
console.log('Showing how the arbitration engine works with existing conference system\n');

// Simulate the existing conference system output
function simulateConferenceOutput() {
    return {
        conference_id: "conf-12345",
        final_response: "Based on the discussion, we recommend implementing a hybrid approach that combines both strategies.",
        debate_history: [
            {
                round: 1,
                model_a_response: "We should prioritize user experience improvements first.",
                model_b_response: "Security should be our top priority before any UX changes.",
                arbiter_response: "Both perspectives are valid. Let's consider a phased approach."
            },
            {
                round: 2,
                model_a_response: "UX improvements will increase user satisfaction and retention.",
                model_b_response: "Security vulnerabilities could compromise user trust permanently.",
                arbiter_response: "A hybrid approach balancing both concerns would be optimal."
            }
        ],
        num_rounds: 2
    };
}

// Convert conference output to agent responses for arbitration
function convertConferenceToAgentResponses(conferenceOutput) {
    const agentResponses = [];
    
    // Extract key points from debate history
    const modelAPoints = [];
    const modelBPoints = [];
    
    conferenceOutput.debate_history.forEach(round => {
        modelAPoints.push(round.model_a_response);
        modelBPoints.push(round.model_b_response);
    });
    
    // Create agent responses based on debate content
    agentResponses.push({
        agent: "ModelA_Advocate",
        proposal: modelAPoints.join(" "),
        confidence: 0.75,
        flags: []
    });
    
    agentResponses.push({
        agent: "ModelB_Advocate", 
        proposal: modelBPoints.join(" "),
        confidence: 0.80,
        flags: []
    });
    
    agentResponses.push({
        agent: "Arbiter_Synthesis",
        proposal: conferenceOutput.final_response,
        confidence: 0.90,
        flags: ["synthesis"]
    });
    
    return agentResponses;
}

// Demo 1: Basic Integration
console.log('≡ƒÄ» Demo 1: Basic Integration');
console.log('=============================');

const conferenceOutput = simulateConferenceOutput();
console.log('≡ƒôï Conference Output:');
console.log(`   Conference ID: ${conferenceOutput.conference_id}`);
console.log(`   Final Response: ${conferenceOutput.final_response}`);
console.log(`   Rounds: ${conferenceOutput.num_rounds}`);

const agentResponses = convertConferenceToAgentResponses(conferenceOutput);
console.log('\n≡ƒöä Converted to Agent Responses:');
agentResponses.forEach((response, index) => {
    console.log(`   Agent ${index + 1}: ${response.agent} (confidence: ${response.confidence})`);
});

// Use arbitration engine to evaluate
arbitrate(
    "What is the best approach for our product strategy?",
    agentResponses
).then(result => {
    console.log('\n≡ƒÅå Arbitration Result:');
    console.log(`   Selected: ${result.selected}`);
    console.log(`   Agent: ${result.selectedAgent}`);
    console.log(`   Confidence: ${result.selectedConfidence}`);
    console.log(`   Justification: ${result.justification}`);
    
    // Demo 2: Enhanced Integration with Flags
    console.log('\n≡ƒÄ» Demo 2: Enhanced Integration with Flags');
    console.log('===========================================');
    
    const enhancedResponses = [
        {
            agent: "SecurityExpert",
            proposal: "Implement comprehensive security audit before any changes",
            confidence: 0.95,
            flags: ["urgent", "veto"]
        },
        {
            agent: "UXDesigner",
            proposal: "Focus on user experience improvements to increase engagement",
            confidence: 0.85,
            flags: []
        },
        {
            agent: "ProductManager",
            proposal: "Balance both security and UX with phased rollout",
            confidence: 0.80,
            flags: ["fallback"]
        }
    ];
    
    return arbitrate(
        "How should we prioritize our development roadmap?",
        enhancedResponses
    );
    
}).then(result => {
    console.log('\n≡ƒÅå Enhanced Arbitration Result:');
    console.log(`   Selected: ${result.selected}`);
    console.log(`   Agent: ${result.selectedAgent}`);
    console.log(`   Confidence: ${result.selectedConfidence}`);
    console.log(`   Justification: ${result.justification}`);
    
    // Demo 3: Multi-Model Scenario
    console.log('\n≡ƒÄ» Demo 3: Multi-Model Scenario');
    console.log('=================================');
    
    const multiModelResponses = [
        {
            agent: "GPT4_Response",
            proposal: "Use advanced AI techniques for code generation and review",
            confidence: 0.88
        },
        {
            agent: "Claude_Response", 
            proposal: "Implement human-AI collaboration for better outcomes",
            confidence: 0.85
        },
        {
            agent: "LocalModel_Response",
            proposal: "Focus on privacy-first local processing solutions",
            confidence: 0.82,
            flags: ["urgent"]
        }
    ];
    
    return arbitrate(
        "What AI approach should we use for our development workflow?",
        multiModelResponses
    );
    
}).then(result => {
    console.log('\n≡ƒÅå Multi-Model Arbitration Result:');
    console.log(`   Selected: ${result.selected}`);
    console.log(`   Agent: ${result.selectedAgent}`);
    console.log(`   Confidence: ${result.selectedConfidence}`);
    console.log(`   Justification: ${result.justification}`);
    
    console.log('\n≡ƒÄë Integration Demo Complete!');
    console.log('\n≡ƒôï Integration Benefits:');
    console.log('   Γ£à Seamless conversion from conference output to agent responses');
    console.log('   Γ£à Enhanced decision-making with confidence scoring');
    console.log('   Γ£à Flag-based conflict resolution (veto, urgent, fallback)');
    console.log('   Γ£à Comprehensive logging and traceability');
    console.log('   Γ£à Support for multiple model types and scenarios');
    console.log('   Γ£à Standalone operation with no external dependencies');
    
}).catch(error => {
    console.error('Γ¥î Demo failed:', error.message);
});