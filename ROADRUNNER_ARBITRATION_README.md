# ≡ƒÅâ Roadrunner ΓÇô Agentic Arbitration Engine

## Γ¥ù Independence Notice

Roadrunner is a **standalone multi-model deliberation system**. It is not embedded within or dependent on any larger agent framework. It provides **modular, agentic arbitration** by evaluating multiple inputs from various logic or model sources and producing a unified resolution.

---

## ≡ƒº¡ Purpose

Roadrunner is a **lightweight agentic deliberation engine**. When multiple agents or logic modules receive the same input, Roadrunner:

* Gathers their proposals
* Evaluates confidence, context, and logic flags
* Optionally applies inter-agent influence or synthesis
* Selects or constructs the most suitable action

This is not a passive ranking system. It is built to support **multi-agent reasoning**, conditional vetoes, preference rules, and arbitration logic.

---

## ΓÜÖ∩╕Å Core Function

```
INPUT ΓåÆ Multiple Agent Responses
           Γåô
   Roadrunner evaluates, compares, or synthesises
           Γåô
       Outputs unified or best decision
```

---

## ≡ƒºá Agent Model

* Agents are **independent logic modules or subsystems**.
* Each receives identical context/input and returns a proposal.
* Roadrunner performs:

  * Confidence filtering
  * Conflict resolution
  * Optional synthesis (averaging, summarisation, fallback)

Agent responses follow this format:

```json
{
  "agent": "[string: unique name]",
  "proposal": "[string: proposed action]",
  "confidence": 0.0 - 1.0,
  "flags": [optional list of string markers]
}
```

---

## ≡ƒº¬ Process Flow

```
1. Input event or user prompt is captured.
2. All registered agents receive input context.
3. Agents respond with structured proposals.
4. Roadrunner evaluates:
   - Confidence scores
   - Flag markers (e.g. veto, urgent)
   - Agent reliability (optional)
5. Resolution:
   - Select highest-confidence
   - Combine if compatible
   - Trigger fallback if no valid results
```

---

## ≡ƒù₧∩╕Å Sample Output

```json
{
  "input": "Summarise today's meeting notes",
  "responses": [
    {
      "agent": "Blackbird",
      "proposal": "Rephrase notes into plain English summary",
      "confidence": 0.82
    },
    {
      "agent": "Snapdragon",
      "proposal": "Tag all entries with #today and archive",
      "confidence": 0.76
    }
  ],
  "selected": "Rephrase notes into plain English summary",
  "justification": "Higher confidence, no conflicts"
}
```

---

## ≡ƒôü Logs

Stored at:

```
/logs/roadrunner/YYYY-MM-DD_HHMMSS.json
```

Includes:

* Input content
* All agent responses
* Evaluation reasoning
* Chosen output

---

## ≡ƒº▒ Constraints

* Maximum number of agents: configurable (default: 5)
* No external memory or recursion loops
* No required inter-agent communication (can be passive)
* All logic is local and stateless per request

---

## ≡ƒÜÇ Quick Start

### Installation

```bash
npm install express cors uuid
```

### Basic Usage

```javascript
const { RoadrunnerArbitrationEngine, arbitrate } = require('./roadrunner');

// Quick arbitration
const result = await arbitrate(
  "What is the best approach?",
  [
    { agent: "AgentA", proposal: "Approach A", confidence: 0.8 },
    { agent: "AgentB", proposal: "Approach B", confidence: 0.9 }
  ]
);

console.log(result.selected); // "Approach B"
```

### Advanced Usage

```javascript
const engine = new RoadrunnerArbitrationEngine({
  maxAgents: 5,
  responseTimeout: 30000,
  logsDir: './logs/roadrunner'
});

// Register agent responses
engine.registerAgentResponse('input-1', 'AgentA', 'Proposal A', 0.8);
engine.registerAgentResponse('input-1', 'AgentB', 'Proposal B', 0.9);

// Evaluate and get result
const result = engine.evaluateResponses('input-1', 'Original input');
```

### API Server

```javascript
const { RoadrunnerAPI } = require('./roadrunner-api');

const api = new RoadrunnerAPI({ port: 3031 });
await api.start();

// Register response via HTTP
fetch('http://localhost:3031/api/register-response', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    inputID: 'test-input',
    agentID: 'my-agent',
    proposal: 'My proposal',
    confidence: 0.8
  })
});
```

---

## ≡ƒôï API Reference

### RoadrunnerArbitrationEngine

#### Constructor Options

```javascript
new RoadrunnerArbitrationEngine({
  maxAgents: 5,           // Maximum number of agents per input
  responseTimeout: 30000, // Timeout in milliseconds
  logsDir: './logs/roadrunner' // Directory for log files
})
```

#### Methods

- `registerAgentResponse(inputID, agentID, proposal, confidence, flags)` - Register an agent response
- `evaluateResponses(inputID, inputContent)` - Evaluate all responses for an input
- `waitForResponses(inputID, inputContent, expectedAgents)` - Wait for responses with timeout
- `getStats()` - Get engine statistics
- `clearAll()` - Clear all pending responses

### HTTP API Endpoints

- `GET /health` - Health check
- `POST /api/register-response` - Register agent response
- `POST /api/evaluate` - Evaluate responses
- `POST /api/wait-for-responses` - Wait for responses with timeout
- `GET /api/stats` - Get engine statistics
- `POST /api/clear` - Clear all pending responses
- `GET /api/logs` - Get recent logs
- `POST /api/arbitrate` - Quick arbitration

---

## ≡ƒº¬ Testing

Run the test suite:

```bash
node roadrunner.test.js
```

Run examples:

```bash
node roadrunner-example.js
```

---

## ≡ƒÄ» Use Cases

### 1. Code Review Arbitration

```javascript
const responses = [
  {
    agent: "SecurityExpert",
    proposal: "Found critical vulnerabilities, reject PR",
    confidence: 0.95,
    flags: ["urgent", "veto"]
  },
  {
    agent: "CodeReviewer", 
    proposal: "Minor issues, approve with suggestions",
    confidence: 0.7
  }
];
```

### 2. Meeting Notes Summarization

```javascript
const responses = [
  {
    agent: "Blackbird",
    proposal: "Rephrase notes into plain English summary",
    confidence: 0.82
  },
  {
    agent: "Snapdragon",
    proposal: "Tag all entries with #today and archive", 
    confidence: 0.76
  }
];
```

### 3. Ethical Dilemma Resolution

```javascript
const responses = [
  {
    agent: "PrivacyAdvocate",
    proposal: "Always prioritize user privacy",
    confidence: 0.85
  },
  {
    agent: "ResearchOptimist",
    proposal: "Collect data with anonymization",
    confidence: 0.75
  },
  {
    agent: "BalancedApproach",
    proposal: "Implement granular privacy controls",
    confidence: 0.9
  }
];
```

---

## ≡ƒöº Configuration

### Environment Variables

- `ROADRUNNER_PORT` - API server port (default: 3031)
- `ROADRUNNER_HOST` - API server host (default: localhost)
- `ROADRUNNER_LOGS_DIR` - Logs directory path

### Flags System

- `veto` - Override other responses, requires fallback
- `urgent` - Prioritize this response
- `fallback` - Use when veto is detected
- `synthesis` - Mark for potential combination with others

---

## ≡ƒôè Monitoring

### Statistics

```javascript
const stats = engine.getStats();
console.log(stats);
// {
//   maxAgents: 5,
//   responseTimeout: 30000,
//   logsDir: './logs/roadrunner',
//   pendingInputs: 2,
//   activeResponses: 3
// }
```

### Logging

All evaluations are automatically logged to timestamped JSON files in the logs directory. Each log includes:

- Input content and ID
- All agent responses
- Selected proposal and justification
- Evaluation metrics
- Timestamp

---

## ≡ƒÜº Future Enhancements

- **Weighted Agents**: Dynamic agent weighting based on performance
- **Synthesis Logic**: Advanced response combination algorithms
- **Debate Rounds**: Multi-round deliberation with agent interaction
- **Visualization**: Web UI for monitoring deliberations
- **Performance Metrics**: Agent reliability tracking
- **Plugin System**: Extensible evaluation strategies

---

## ≡ƒôä License

MIT License - See LICENSE file for details.

---

## ≡ƒñ¥ Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

---

## ≡ƒô₧ Support

For questions, issues, or contributions, please open an issue on the repository.

---

**Roadrunner** - *Decisive, agentic decision layer for multi-model coordination and arbitration.*