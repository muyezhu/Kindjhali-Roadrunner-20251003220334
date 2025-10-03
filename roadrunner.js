/**
 * ≡ƒÅâ Roadrunner ΓÇô Agentic Arbitration Engine
 * 
 * A standalone multi-model deliberation system for evaluating multiple inputs
 * from various logic or model sources and producing a unified resolution.
 * 
 * @version 1.0.0
 * @author Roadrunner Team
 */

const fs = require('fs');
const path = require('path');

// Simple UUID generator (fallback if uuid package not available)
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

class RoadrunnerArbitrationEngine {
    constructor(options = {}) {
        this.maxAgents = options.maxAgents || 5;
        this.responseTimeout = options.responseTimeout || 30000; // 30 seconds
        this.logsDir = options.logsDir || path.join(process.cwd(), 'logs', 'roadrunner');
        this.agentResponses = new Map(); // inputID -> agent responses
        this.pendingInputs = new Map(); // inputID -> timeout handlers
        
        // Ensure logs directory exists
        this.ensureLogsDirectory();
        
        console.log(`≡ƒÅâ Roadrunner Arbitration Engine initialized`);
        console.log(`   Max agents: ${this.maxAgents}`);
        console.log(`   Response timeout: ${this.responseTimeout}ms`);
        console.log(`   Logs directory: ${this.logsDir}`);
    }

    /**
     * Register an agent response for a given input
     * @param {string} inputID - Unique identifier for the input
     * @param {string} agentID - Unique identifier for the agent
     * @param {string} proposal - The agent's proposed action
     * @param {number} confidence - Confidence score (0.0 - 1.0)
     * @param {Array<string>} flags - Optional flags (e.g., 'veto', 'urgent', 'fallback')
     */
    registerAgentResponse(inputID, agentID, proposal, confidence, flags = []) {
        // Validate inputs
        if (!inputID || !agentID || !proposal) {
            throw new Error('inputID, agentID, and proposal are required');
        }
        
        if (confidence < 0 || confidence > 1) {
            throw new Error('Confidence must be between 0.0 and 1.0');
        }

        // Initialize responses array for this input if it doesn't exist
        if (!this.agentResponses.has(inputID)) {
            this.agentResponses.set(inputID, []);
        }

        const responses = this.agentResponses.get(inputID);
        
        // Check if agent already responded to this input
        const existingResponse = responses.find(r => r.agent === agentID);
        if (existingResponse) {
            console.warn(`ΓÜá∩╕Å  Agent ${agentID} already responded to input ${inputID}. Updating response.`);
            existingResponse.proposal = proposal;
            existingResponse.confidence = confidence;
            existingResponse.flags = flags;
            existingResponse.timestamp = new Date().toISOString();
        } else {
            // Check max agents limit
            if (responses.length >= this.maxAgents) {
                throw new Error(`Maximum number of agents (${this.maxAgents}) exceeded for input ${inputID}`);
            }

            // Add new response
            responses.push({
                agent: agentID,
                proposal: proposal,
                confidence: confidence,
                flags: flags,
                timestamp: new Date().toISOString()
            });
        }

        console.log(`≡ƒô¥ Registered response from ${agentID} for input ${inputID} (confidence: ${confidence})`);
        
        // Check if we should trigger evaluation
        this.checkEvaluationTrigger(inputID);
    }

    /**
     * Evaluate all responses for a given input and return the best decision
     * @param {string} inputID - Unique identifier for the input
     * @param {string} inputContent - The original input content (for logging)
     * @returns {Object} Evaluation result with selected proposal and justification
     */
    evaluateResponses(inputID, inputContent = '') {
        const responses = this.agentResponses.get(inputID);
        
        if (!responses || responses.length === 0) {
            throw new Error(`No responses found for input ${inputID}`);
        }

        console.log(`≡ƒöì Evaluating ${responses.length} responses for input ${inputID}`);

        // Apply confidence filtering (remove responses below threshold)
        const minConfidence = 0.3; // Minimum confidence threshold
        const validResponses = responses.filter(r => r.confidence >= minConfidence);
        
        if (validResponses.length === 0) {
            throw new Error(`No responses meet minimum confidence threshold (${minConfidence})`);
        }

        // Check for veto flags
        const vetoResponses = validResponses.filter(r => r.flags.includes('veto'));
        if (vetoResponses.length > 0) {
            console.log(`≡ƒÜ½ Veto detected from agents: ${vetoResponses.map(r => r.agent).join(', ')}`);
            // In case of veto, we might want to return a fallback or ask for human intervention
            const fallbackResponse = validResponses.find(r => r.flags.includes('fallback'));
            if (fallbackResponse) {
                return this.createEvaluationResult(inputID, inputContent, validResponses, fallbackResponse, 'Veto detected, using fallback response');
            }
        }

        // Check for urgent flags
        const urgentResponses = validResponses.filter(r => r.flags.includes('urgent'));
        if (urgentResponses.length > 0) {
            console.log(`ΓÜí Urgent responses detected from agents: ${urgentResponses.map(r => r.agent).join(', ')}`);
            // Prioritize urgent responses
            const bestUrgent = urgentResponses.reduce((best, current) => 
                current.confidence > best.confidence ? current : best
            );
            return this.createEvaluationResult(inputID, inputContent, validResponses, bestUrgent, 'Urgent response selected');
        }

        // Select highest confidence response
        const bestResponse = validResponses.reduce((best, current) => 
            current.confidence > best.confidence ? current : best
        );

        // Check if we should synthesize multiple responses
        const highConfidenceResponses = validResponses.filter(r => r.confidence >= 0.8);
        if (highConfidenceResponses.length > 1) {
            console.log(`≡ƒöä Multiple high-confidence responses detected, considering synthesis`);
            // For now, we'll select the highest confidence, but this could be extended
            // to synthesize responses based on compatibility
        }

        const justification = this.generateJustification(validResponses, bestResponse);
        return this.createEvaluationResult(inputID, inputContent, validResponses, bestResponse, justification);
    }

    /**
     * Create evaluation result object
     */
    createEvaluationResult(inputID, inputContent, allResponses, selectedResponse, justification) {
        const result = {
            input: inputContent,
            inputID: inputID,
            timestamp: new Date().toISOString(),
            responses: allResponses,
            selected: selectedResponse.proposal,
            selectedAgent: selectedResponse.agent,
            selectedConfidence: selectedResponse.confidence,
            justification: justification,
            evaluationMetrics: {
                totalResponses: allResponses.length,
                averageConfidence: allResponses.reduce((sum, r) => sum + r.confidence, 0) / allResponses.length,
                confidenceRange: {
                    min: Math.min(...allResponses.map(r => r.confidence)),
                    max: Math.max(...allResponses.map(r => r.confidence))
                }
            }
        };

        // Log the evaluation
        this.logEvaluation(result);
        
        // Clean up processed responses
        this.agentResponses.delete(inputID);
        if (this.pendingInputs.has(inputID)) {
            clearTimeout(this.pendingInputs.get(inputID));
            this.pendingInputs.delete(inputID);
        }

        return result;
    }

    /**
     * Generate justification for the selected response
     */
    generateJustification(allResponses, selectedResponse) {
        const reasons = [];
        
        if (selectedResponse.confidence >= 0.9) {
            reasons.push('Very high confidence');
        } else if (selectedResponse.confidence >= 0.7) {
            reasons.push('High confidence');
        } else {
            reasons.push('Highest available confidence');
        }

        if (selectedResponse.flags.includes('urgent')) {
            reasons.push('marked as urgent');
        }

        if (selectedResponse.flags.includes('veto')) {
            reasons.push('veto override');
        }

        const otherConfidences = allResponses
            .filter(r => r.agent !== selectedResponse.agent)
            .map(r => r.confidence);
        
        if (otherConfidences.length > 0) {
            const avgOtherConfidence = otherConfidences.reduce((sum, c) => sum + c, 0) / otherConfidences.length;
            if (selectedResponse.confidence > avgOtherConfidence + 0.1) {
                reasons.push('significantly higher than alternatives');
            }
        }

        return reasons.join(', ');
    }

    /**
     * Check if evaluation should be triggered (all agents responded or timeout)
     */
    checkEvaluationTrigger(inputID) {
        const responses = this.agentResponses.get(inputID);
        if (!responses) return;

        // If we have responses from all expected agents, trigger evaluation
        // For now, we'll trigger when we have at least 2 responses or after timeout
        if (responses.length >= 2) {
            console.log(`Γ£à Sufficient responses received for input ${inputID}, ready for evaluation`);
        }
    }

    /**
     * Wait for agent responses with timeout
     * @param {string} inputID - Input identifier
     * @param {string} inputContent - Input content
     * @param {number} expectedAgents - Number of agents expected to respond
     * @returns {Promise<Object>} Evaluation result
     */
    async waitForResponses(inputID, inputContent, expectedAgents = 2) {
        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                console.log(`ΓÅ░ Timeout reached for input ${inputID}`);
                try {
                    const result = this.evaluateResponses(inputID, inputContent);
                    resolve(result);
                } catch (error) {
                    reject(new Error(`Timeout: ${error.message}`));
                }
            }, this.responseTimeout);

            this.pendingInputs.set(inputID, timeoutId);

            // Check if we already have enough responses
            const responses = this.agentResponses.get(inputID);
            if (responses && responses.length >= expectedAgents) {
                clearTimeout(timeoutId);
                this.pendingInputs.delete(inputID);
                try {
                    const result = this.evaluateResponses(inputID, inputContent);
                    resolve(result);
                } catch (error) {
                    reject(error);
                }
            }
        });
    }

    /**
     * Log evaluation result to file
     */
    logEvaluation(result) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `${timestamp}.json`;
        const filepath = path.join(this.logsDir, filename);

        try {
            fs.writeFileSync(filepath, JSON.stringify(result, null, 2));
            console.log(`≡ƒôä Evaluation logged to: ${filepath}`);
        } catch (error) {
            console.error(`Γ¥î Failed to log evaluation: ${error.message}`);
        }
    }

    /**
     * Ensure logs directory exists
     */
    ensureLogsDirectory() {
        try {
            if (!fs.existsSync(this.logsDir)) {
                fs.mkdirSync(this.logsDir, { recursive: true });
                console.log(`≡ƒôü Created logs directory: ${this.logsDir}`);
            }
        } catch (error) {
            console.error(`Γ¥î Failed to create logs directory: ${error.message}`);
        }
    }

    /**
     * Get statistics about the arbitration engine
     */
    getStats() {
        return {
            maxAgents: this.maxAgents,
            responseTimeout: this.responseTimeout,
            logsDir: this.logsDir,
            pendingInputs: this.pendingInputs.size,
            activeResponses: this.agentResponses.size
        };
    }

    /**
     * Clear all pending responses and timeouts
     */
    clearAll() {
        this.agentResponses.clear();
        this.pendingInputs.forEach(timeoutId => clearTimeout(timeoutId));
        this.pendingInputs.clear();
        console.log(`≡ƒº╣ Cleared all pending responses and timeouts`);
    }
}

// Export the class and a convenience function
module.exports = {
    RoadrunnerArbitrationEngine,
    
    /**
     * Create a new Roadrunner instance with default settings
     */
    createEngine: (options) => new RoadrunnerArbitrationEngine(options),
    
    /**
     * Convenience function for quick arbitration
     */
    arbitrate: async (inputContent, agentResponses, options = {}) => {
        const engine = new RoadrunnerArbitrationEngine(options);
        const inputID = generateUUID();
        
        // Register all agent responses
        agentResponses.forEach(response => {
            engine.registerAgentResponse(
                inputID,
                response.agent,
                response.proposal,
                response.confidence,
                response.flags || []
            );
        });
        
        // Evaluate and return result
        return engine.evaluateResponses(inputID, inputContent);
    }
};