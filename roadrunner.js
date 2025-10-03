const fs = require('fs');
const path = require('path');

const clampConfidence = (value) => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 0;
  }
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
};

const sanitizeInputId = (inputId) => {
  return String(inputId ?? 'input')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(0, 80) || 'input';
};

class RoadrunnerEngine {
  constructor(options = {}) {
    this.inputs = new Map();
    this.agentWeights = new Map();
    this.minConfidence = typeof options.minConfidence === 'number' ? clampConfidence(options.minConfidence) : 0;
    if (options.agentWeights && typeof options.agentWeights === 'object') {
      Object.entries(options.agentWeights).forEach(([agent, weight]) => {
        if (typeof weight === 'number' && weight > 0) {
          this.agentWeights.set(agent, weight);
        }
      });
    }

    this.logDir = path.resolve(options.logDir || path.join(__dirname, 'logs', 'roadrunner'));
  }

  async ensureLogDir() {
    await fs.promises.mkdir(this.logDir, { recursive: true });
  }

  setAgentWeight(agent, weight) {
    if (typeof agent !== 'string' || !agent.trim()) {
      throw new Error('agent must be a non-empty string');
    }
    if (typeof weight !== 'number' || weight <= 0) {
      throw new Error('weight must be a positive number');
    }
    this.agentWeights.set(agent, weight);
  }

  registerInput(inputId, inputPayload, metadata = {}) {
    const key = String(inputId);
    const existing = this.inputs.get(key) || { responses: [] };
    this.inputs.set(key, {
      ...existing,
      input: inputPayload,
      metadata: {
        ...(existing.metadata || {}),
        ...metadata
      },
      createdAt: existing.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  registerAgentResponse(inputId, agentId, proposal, confidence, flags = []) {
    if (typeof agentId !== 'string' || !agentId.trim()) {
      throw new Error('agentId must be a non-empty string');
    }
    if (typeof proposal !== 'string' || !proposal.trim()) {
      throw new Error('proposal must be a non-empty string');
    }

    const normalizedConfidence = clampConfidence(confidence);

    if (!Array.isArray(flags)) {
      throw new Error('flags must be an array of strings');
    }

    const normalizedFlags = flags.map((flag) => {
      if (typeof flag !== 'string') {
        throw new Error('flags must be an array of strings');
      }
      return flag.trim();
    });

    const key = String(inputId);
    const entry = this.inputs.get(key) || {
      responses: [],
      createdAt: new Date().toISOString()
    };

    const responseRecord = {
      agent: agentId,
      proposal,
      confidence: normalizedConfidence,
      flags: normalizedFlags,
      receivedAt: new Date().toISOString()
    };

    entry.responses = [...(entry.responses || []), responseRecord];
    entry.updatedAt = new Date().toISOString();

    this.inputs.set(key, entry);
    return responseRecord;
  }

  computeInfluenceMap(responses) {
    const influenceMap = new Map();
    const details = [];

    responses.forEach((response) => {
      (response.flags || []).forEach((flag) => {
        if (!flag) return;
        if (flag.toLowerCase() === 'urgent') {
          const boost = 0.05;
          const prev = influenceMap.get(response.agent) || 0;
          influenceMap.set(response.agent, prev + boost);
          details.push({
            type: 'self-boost',
            sourceAgent: response.agent,
            targetAgent: response.agent,
            flag,
            delta: boost
          });
        } else if (flag.toLowerCase() === 'caution') {
          const penalty = -0.05;
          const prev = influenceMap.get(response.agent) || 0;
          influenceMap.set(response.agent, prev + penalty);
          details.push({
            type: 'self-penalty',
            sourceAgent: response.agent,
            targetAgent: response.agent,
            flag,
            delta: penalty
          });
        } else if (flag.startsWith('endorse:')) {
          const target = flag.split(':')[1];
          if (target) {
            const boost = 0.05;
            const prev = influenceMap.get(target) || 0;
            influenceMap.set(target, prev + boost);
            details.push({
              type: 'endorsement',
              sourceAgent: response.agent,
              targetAgent: target,
              flag,
              delta: boost
            });
          }
        } else if (flag.startsWith('oppose:')) {
          const target = flag.split(':')[1];
          if (target) {
            const penalty = -0.05;
            const prev = influenceMap.get(target) || 0;
            influenceMap.set(target, prev + penalty);
            details.push({
              type: 'opposition',
              sourceAgent: response.agent,
              targetAgent: target,
              flag,
              delta: penalty
            });
          }
        }
      });
    });

    return { influenceMap, influenceDetails: details };
  }

  async evaluateResponses(inputId, options = {}) {
    const key = String(inputId);
    const entry = this.inputs.get(key);

    if (!entry || !Array.isArray(entry.responses) || entry.responses.length === 0) {
      throw new Error(`No agent responses registered for inputId '${key}'`);
    }

    const minConfidence = typeof options.minConfidence === 'number'
      ? clampConfidence(options.minConfidence)
      : this.minConfidence;

    const timestamp = new Date().toISOString();

    const vetoResponses = entry.responses.filter((response) =>
      (response.flags || []).some((flag) => flag.toLowerCase() === 'veto')
    );

    let decision;
    const evaluationDetails = {
      timestamp,
      minConfidence,
      rejected: [],
      belowThreshold: [],
      scores: [],
      influenceDetails: []
    };

    if (vetoResponses.length > 0) {
      decision = {
        inputId: key,
        input: entry.input,
        responses: entry.responses,
        status: 'veto',
        selectedAgent: null,
        selected: null,
        justification: `Evaluation halted: veto flag present from ${vetoResponses.map((r) => r.agent).join(', ')}`,
        evaluation: {
          ...evaluationDetails,
          vetoedBy: vetoResponses.map((r) => r.agent)
        },
        metadata: entry.metadata || {},
        createdAt: entry.createdAt,
        evaluatedAt: timestamp
      };

      await this.writeDecisionLog(key, decision, timestamp);
      return decision;
    }

    const { influenceMap, influenceDetails } = this.computeInfluenceMap(entry.responses);
    evaluationDetails.influenceDetails = influenceDetails;

    const consideredResponses = [];
    entry.responses.forEach((response) => {
      if (response.confidence < minConfidence && !(response.flags || []).includes('fallback')) {
        evaluationDetails.belowThreshold.push(response);
        return;
      }
      consideredResponses.push(response);
    });

    const scoring = consideredResponses.map((response) => {
      const agentWeight = this.agentWeights.get(response.agent) || 1;
      const baseConfidence = response.confidence;
      const weightedScore = baseConfidence * agentWeight;
      const influenceAdjustment = influenceMap.get(response.agent) || 0;
      const finalScore = weightedScore + influenceAdjustment;
      const scoreRecord = {
        agent: response.agent,
        proposal: response.proposal,
        confidence: baseConfidence,
        weight: agentWeight,
        weightedScore,
        influenceAdjustment,
        finalScore,
        flags: response.flags
      };
      evaluationDetails.scores.push(scoreRecord);
      return { response, scoreRecord };
    });

    const validScoring = scoring.filter(({ scoreRecord }) => scoreRecord.finalScore > 0);

    let winningResponse;
    if (validScoring.length > 0) {
      winningResponse = validScoring.sort((a, b) => b.scoreRecord.finalScore - a.scoreRecord.finalScore)[0].response;
      if ((winningResponse.flags || []).includes('fallback')) {
        evaluationDetails.fallbackUsed = true;
      }
    }

    if (!winningResponse) {
      const fallbackCandidates = entry.responses
        .filter((response) => (response.flags || []).includes('fallback'))
        .sort((a, b) => b.confidence - a.confidence);

      if (fallbackCandidates.length > 0) {
        winningResponse = fallbackCandidates[0];
        evaluationDetails.fallbackUsed = true;
      }
    }

    if (!winningResponse) {
      decision = {
        inputId: key,
        input: entry.input,
        responses: entry.responses,
        status: 'no_selection',
        selectedAgent: null,
        selected: null,
        justification: 'No agent responses met the minimum confidence and no fallback response was provided.',
        evaluation: evaluationDetails,
        metadata: entry.metadata || {},
        createdAt: entry.createdAt,
        evaluatedAt: timestamp
      };

      await this.writeDecisionLog(key, decision, timestamp);
      return decision;
    }

    const justificationParts = [`Selected agent '${winningResponse.agent}' with proposal '${winningResponse.proposal}'.`];
    if ((winningResponse.flags || []).length > 0) {
      justificationParts.push(`Applied flags: ${winningResponse.flags.join(', ')}.`);
    }
    if (this.agentWeights.has(winningResponse.agent)) {
      justificationParts.push(`Agent weight ${this.agentWeights.get(winningResponse.agent)} influenced the decision.`);
    }
    if (evaluationDetails.influenceDetails.length > 0) {
      justificationParts.push('Inter-agent influence adjustments were considered.');
    }

    decision = {
      inputId: key,
      input: entry.input,
      responses: entry.responses,
      status: evaluationDetails.fallbackUsed ? 'fallback' : 'selected',
      selectedAgent: winningResponse.agent,
      selected: winningResponse.proposal,
      justification: justificationParts.join(' '),
      evaluation: evaluationDetails,
      metadata: entry.metadata || {},
      createdAt: entry.createdAt,
      evaluatedAt: timestamp
    };

    await this.writeDecisionLog(key, decision, timestamp, winningResponse.agent);
    return decision;
  }

  async writeDecisionLog(inputId, decision, timestamp, agentId = null) {
    await this.ensureLogDir();
    const sanitizedId = sanitizeInputId(inputId);
    const dateStamp = timestamp
      .replace(/[:]/g, '')
      .replace('T', '_')
      .split('.')[0];
    const agentSuffix = agentId ? `_${sanitizeInputId(agentId)}` : '';
    const fileName = `${dateStamp}${agentSuffix || ''}_${sanitizedId}.json`;
    const filePath = path.join(this.logDir, fileName);
    const payload = {
      ...decision,
      logFile: filePath
    };
    await fs.promises.writeFile(filePath, JSON.stringify(payload, null, 2), 'utf8');
    return filePath;
  }

  reset(inputId) {
    if (typeof inputId === 'undefined') {
      this.inputs.clear();
      return;
    }
    const key = String(inputId);
    this.inputs.delete(key);
  }
}

module.exports = RoadrunnerEngine;
