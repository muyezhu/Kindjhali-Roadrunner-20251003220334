/**
 * ≡ƒîÉ Roadrunner API Interface
 * 
 * HTTP API endpoints for external agent modules to interact with Roadrunner
 */

const express = require('express');
const cors = require('cors');
const { RoadrunnerArbitrationEngine } = require('./roadrunner');
const path = require('path');

// Simple UUID generator (no external dependency)
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

class RoadrunnerAPI {
    constructor(options = {}) {
        this.port = options.port || 3031;
        this.host = options.host || 'localhost';
        this.engine = new RoadrunnerArbitrationEngine(options);
        this.app = express();
        
        this.setupMiddleware();
        this.setupRoutes();
        
        console.log(`≡ƒîÉ Roadrunner API initialized on ${this.host}:${this.port}`);
    }

    setupMiddleware() {
        this.app.use(cors());
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // Request logging
        this.app.use((req, res, next) => {
            console.log(`≡ƒôí ${req.method} ${req.path} - ${new Date().toISOString()}`);
            next();
        });
    }

    setupRoutes() {
        // Health check
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'healthy',
                timestamp: new Date().toISOString(),
                engine: this.engine.getStats()
            });
        });

        // Register agent response
        this.app.post('/api/register-response', (req, res) => {
            try {
                const { inputID, agentID, proposal, confidence, flags } = req.body;
                
                this.engine.registerAgentResponse(inputID, agentID, proposal, confidence, flags || []);
                
                res.json({
                    success: true,
                    message: 'Response registered successfully',
                    inputID,
                    agentID
                });
            } catch (error) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Evaluate responses for an input
        this.app.post('/api/evaluate', (req, res) => {
            try {
                const { inputID, inputContent } = req.body;
                
                const result = this.engine.evaluateResponses(inputID, inputContent || '');
                
                res.json({
                    success: true,
                    result
                });
            } catch (error) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Wait for responses with timeout
        this.app.post('/api/wait-for-responses', async (req, res) => {
            try {
                const { inputID, inputContent, expectedAgents } = req.body;
                
                const result = await this.engine.waitForResponses(
                    inputID, 
                    inputContent || '', 
                    expectedAgents || 2
                );
                
                res.json({
                    success: true,
                    result
                });
            } catch (error) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Get engine statistics
        this.app.get('/api/stats', (req, res) => {
            res.json({
                success: true,
                stats: this.engine.getStats()
            });
        });

        // Clear all pending responses
        this.app.post('/api/clear', (req, res) => {
            this.engine.clearAll();
            res.json({
                success: true,
                message: 'All pending responses cleared'
            });
        });

        // Get recent logs
        this.app.get('/api/logs', (req, res) => {
            try {
                const fs = require('fs');
                const logsDir = this.engine.logsDir;
                
                if (!fs.existsSync(logsDir)) {
                    return res.json({
                        success: true,
                        logs: []
                    });
                }
                
                const logFiles = fs.readdirSync(logsDir)
                    .filter(file => file.endsWith('.json'))
                    .sort()
                    .reverse() // Most recent first
                    .slice(0, 10); // Last 10 logs
                
                const logs = logFiles.map(file => {
                    const content = fs.readFileSync(path.join(logsDir, file), 'utf8');
                    return {
                        filename: file,
                        content: JSON.parse(content)
                    };
                });
                
                res.json({
                    success: true,
                    logs
                });
            } catch (error) {
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Convenience endpoint for quick arbitration
        this.app.post('/api/arbitrate', async (req, res) => {
            try {
                const { inputContent, agentResponses } = req.body;
                
                if (!inputContent || !agentResponses || !Array.isArray(agentResponses)) {
                    return res.status(400).json({
                        success: false,
                        error: 'inputContent and agentResponses array are required'
                    });
                }
                
                const { arbitrate } = require('./roadrunner');
                const result = await arbitrate(inputContent, agentResponses, {
                    logsDir: this.engine.logsDir
                });
                
                res.json({
                    success: true,
                    result
                });
            } catch (error) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Error handling
        this.app.use((error, req, res, next) => {
            console.error('Γ¥î API Error:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        });

        // 404 handler
        this.app.use((req, res) => {
            res.status(404).json({
                success: false,
                error: 'Endpoint not found',
                path: req.path
            });
        });
    }

    start() {
        return new Promise((resolve, reject) => {
            try {
                this.server = this.app.listen(this.port, this.host, () => {
                    console.log(`≡ƒÜÇ Roadrunner API server started on http://${this.host}:${this.port}`);
                    console.log(`≡ƒôï Available endpoints:`);
                    console.log(`   GET  /health - Health check`);
                    console.log(`   POST /api/register-response - Register agent response`);
                    console.log(`   POST /api/evaluate - Evaluate responses`);
                    console.log(`   POST /api/wait-for-responses - Wait for responses with timeout`);
                    console.log(`   GET  /api/stats - Get engine statistics`);
                    console.log(`   POST /api/clear - Clear all pending responses`);
                    console.log(`   GET  /api/logs - Get recent logs`);
                    console.log(`   POST /api/arbitrate - Quick arbitration`);
                    resolve();
                });
            } catch (error) {
                reject(error);
            }
        });
    }

    stop() {
        return new Promise((resolve) => {
            if (this.server) {
                this.server.close(() => {
                    console.log('≡ƒ¢æ Roadrunner API server stopped');
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }
}

// Export the class and convenience function
module.exports = {
    RoadrunnerAPI,
    
    /**
     * Create and start a Roadrunner API server
     */
    createServer: async (options = {}) => {
        const api = new RoadrunnerAPI(options);
        await api.start();
        return api;
    }
};

// Start server if this file is run directly
if (require.main === module) {
    const api = new RoadrunnerAPI();
    api.start().catch(console.error);
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
        console.log('\n≡ƒ¢æ Shutting down Roadrunner API...');
        await api.stop();
        process.exit(0);
    });
}