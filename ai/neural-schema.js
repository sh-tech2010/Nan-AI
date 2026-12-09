/**
 * Neural Schema Mechanism (based on McCauley, 2002 - "Neural Schemas: Toward a Comprehensive Mechanism of Mind"):
 * - 4 Node Types: Item Nodes ([-1, 1] -> ON/OFF/UNKNOWN), Action Nodes, Schema Nodes (context -> action -> result), Goal Nodes
 * - Forward Spreading Activation + Backward Spreading Desirability
 * - Schema Reliability & Correlation (Eq. 8.1) + Result/Context Spin-offs
 * - Baars' Global Workspace "Consciousness" (Attention Spotlight + Broadcast)
 * - System Gain (Eq. 9.1)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AINeuralSchema = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const THRESHOLD = 0.35;

  function activationToState(act) {
    if (act > THRESHOLD) return 1; // ON
    if (act < -THRESHOLD) return -1; // OFF
    return 0; // UNKNOWN
  }

  // Equation 9.1: Gain = 1 / (1 + exp(-5 * (avgPositive - avgNegative)))
  function computeGain(avgPos, avgNeg) {
    const x = avgPos - avgNeg;
    return 1 / (1 + Math.exp(-5 * x));
  }

  class NeuralSchemaEngine {
    constructor() {
      this.cycle = 0;
      this.items = new Map();
      this.actions = new Map();
      this.schemas = new Map();
      this.goals = new Map();
      this.spotlight = [];
      this.lastBroadcast = [];
      this.gain = 0.5;
      this.nodeLog = [];

      this._initPrimitiveNodes();
    }

    _initPrimitiveNodes() {
      const primitiveItems = [
        'sense_greeting',
        'sense_math',
        'sense_memory',
        'sense_dictionary',
        'sense_coding',
        'sense_story',
        'sense_emotion_neg',
        'sense_emotion_pos',
        'sense_has_name',
        'sense_user_satisfied',
        'sense_user_confused',
      ];
      for (const id of primitiveItems) {
        this.items.set(id, {
          id,
          type: 'item',
          primitive: true,
          activation: 0,
          state: 0,
          desirability: 0,
          history: [0, 0, 0, 0, 0],
          consciousness: 0,
        });
      }

      const primitiveGoals = [
        { id: 'goal_help_user', targetItem: 'sense_user_satisfied', includeState: 1, desirability: 0.9 },
        { id: 'goal_avoid_confusion', targetItem: 'sense_user_confused', includeState: 1, desirability: -0.85 },
      ];
      for (const g of primitiveGoals) {
        this.goals.set(g.id, { ...g, type: 'goal', primitive: true });
      }

      const initialSchemas = [
        { id: 'schema_greet', context: ['sense_greeting'], action: 'act_greet', result: 'sense_user_satisfied' },
        { id: 'schema_calc', context: ['sense_math'], action: 'act_calculate', result: 'sense_user_satisfied' },
        { id: 'schema_mem', context: ['sense_memory'], action: 'act_memory', result: 'sense_user_satisfied' },
        { id: 'schema_dict', context: ['sense_dictionary'], action: 'act_dictionary', result: 'sense_user_satisfied' },
        { id: 'schema_code', context: ['sense_coding'], action: 'act_coding_tutor', result: 'sense_user_satisfied' },
        { id: 'schema_story', context: ['sense_story'], action: 'act_story_llm', result: 'sense_user_satisfied' },
        { id: 'schema_empathy', context: ['sense_emotion_neg'], action: 'act_empathize', result: 'sense_user_satisfied' },
        { id: 'schema_chat', context: [], action: 'act_chat_llm', result: 'sense_user_satisfied' },
      ];

      for (const s of initialSchemas) {
        this.actions.set(s.action, { id: s.action, type: 'action', primitive: true, executions: 0 });
        this.schemas.set(s.id, {
          id: s.id,
          type: 'schema',
          context: [...s.context],
          action: s.action,
          result: s.result,
          activation: 0.2,
          desirability: 0.5,
          reliability: 0.85,
          localReliability: 0.85,
          correlation: 0.8,
          activations: 0,
          successes: 0,
          respondingToBroadcast: false,
        });
      }
    }

    setSense(itemId, value) {
      const item = this.items.get(itemId);
      if (!item) return;
      const clamped = Math.max(-1, Math.min(1, value));
      item.history.shift();
      item.history.push(item.activation);
      item.activation = clamped;
      item.state = activationToState(clamped);
    }

    /**
     * Runs one full Neural Schema cycle (Appendix B Node Manager):
     * 1. Decay & Forward Activation
     * 2. Backward Desirability Propagation from Goal Nodes
     * 3. Attention Spotlight & "Conscious" Broadcast
     * 4. Schema Selection & System Gain (Eq. 9.1)
     */
    runCycle(sensoryMap = {}) {
      this.cycle++;

      // Reset senses slightly (decay) then apply current sensory inputs
      for (const item of this.items.values()) {
        if (!(item.id in sensoryMap)) {
          item.history.shift();
          item.history.push(item.activation);
          item.activation *= 0.65;
          item.state = activationToState(item.activation);
        }
        item.desirability = 0;
      }

      for (const [k, v] of Object.entries(sensoryMap)) {
        this.setSense(k, v);
      }

      // Backward Desirability Propagation from Goal Nodes
      let posSum = 0;
      let posCount = 0;
      let negSum = 0;
      let negCount = 0;

      for (const goal of this.goals.values()) {
        const target = this.items.get(goal.targetItem);
        if (!target) continue;
        target.desirability += goal.desirability;
        if (goal.desirability >= 0) {
          posSum += Math.max(0, target.activation) * goal.desirability;
          posCount++;
        } else {
          negSum += Math.max(0, target.activation) * Math.abs(goal.desirability);
          negCount++;
        }
      }

      // Propagate desirability to schemas whose result matches target item
      for (const schema of this.schemas.values()) {
        const resItem = this.items.get(schema.result);
        schema.desirability = resItem ? resItem.desirability * schema.reliability : 0.3;

        // Forward Activation via context links
        let ctxSum = 0;
        let applicable = true;
        for (const ctxId of schema.context) {
          const ctxItem = this.items.get(ctxId);
          if (!ctxItem || ctxItem.state !== 1) applicable = false;
          ctxSum += ctxItem ? Math.max(0, ctxItem.activation) : 0;
        }
        const baseAct = schema.context.length > 0 ? ctxSum / schema.context.length : 0.35;
        schema.activation = applicable ? Math.min(1, baseAct + 0.25 * schema.desirability) : baseAct * 0.2;
        schema.applicable = applicable;
      }

      // Attention Spotlight (top ~30% of Item nodes by slope + desirability)
      const candidates = [];
      for (const item of this.items.values()) {
        const avgPrev = item.history.reduce((a, b) => a + b, 0) / item.history.length;
        const slope = Math.abs(item.activation - avgPrev) + Math.abs(item.desirability) * 0.4;
        item.consciousness = slope;
        candidates.push(item);
      }
      candidates.sort((a, b) => b.consciousness - a.consciousness);
      const spotlightCount = Math.max(2, Math.ceil(candidates.length * 0.3));
      this.spotlight = candidates.slice(0, spotlightCount).map((n) => n.id);
      this.lastBroadcast = this.spotlight.filter((id) => this.items.get(id).state === 1);

      // "Conscious" Broadcast to Schema Nodes
      for (const schema of this.schemas.values()) {
        schema.respondingToBroadcast = this.lastBroadcast.includes(schema.result);
        if (schema.respondingToBroadcast) {
          schema.activation = Math.min(1, schema.activation + 0.15);
        }
      }

      // Select winning schema
      let bestSchema = null;
      let bestScore = -Infinity;
      for (const schema of this.schemas.values()) {
        const score = (schema.applicable ? 1 : 0.15) * schema.activation * schema.correlation;
        if (score > bestScore) {
          bestScore = score;
          bestSchema = schema;
        }
      }

      if (bestSchema) {
        bestSchema.activations++;
        const actNode = this.actions.get(bestSchema.action);
        if (actNode) actNode.executions++;
      }

      // Update System Gain (Eq. 9.1)
      const avgPos = posCount > 0 ? posSum / posCount : 0.5;
      const avgNeg = negCount > 0 ? negSum / negCount : 0;
      this.gain = Number(computeGain(avgPos, avgNeg).toFixed(3));

      return {
        cycle: this.cycle,
        gain: this.gain,
        winningSchema: bestSchema ? bestSchema.id : null,
        winningAction: bestSchema ? bestSchema.action : null,
        spotlight: [...this.spotlight],
        broadcast: [...this.lastBroadcast],
      };
    }

    /**
     * Reinforcement / Spin-off update from user reward (+1 or -1).
     */
    applyReward(delta, lastSchemaId) {
      const isPositive = delta > 0;
      this.setSense('sense_user_satisfied', isPositive ? 0.9 : -0.6);
      this.setSense('sense_user_confused', isPositive ? -0.8 : 0.85);

      const schema = lastSchemaId ? this.schemas.get(lastSchemaId) : null;
      if (schema) {
        schema.activations++;
        if (isPositive) schema.successes++;
        schema.reliability = Math.max(
          0.1,
          Math.min(0.99, (schema.successes + 1) / (schema.activations + 1))
        );
        // Correlation spin-off when a schema proves locally reliable
        if (!isPositive && this.schemas.size < 40) {
          const spinId = `${schema.id}_spin_${this.cycle}`;
          this.schemas.set(spinId, {
            ...schema,
            id: spinId,
            reliability: 0.65,
            correlation: 0.75,
            activations: 1,
            successes: 0,
          });
          this.nodeLog.unshift(`Spin-off Schema created: ${spinId} on cycle ${this.cycle}`);
          if (this.nodeLog.length > 15) this.nodeLog.pop();
        }
      }

      return this.runCycle();
    }

    getSummary() {
      return {
        cycle: this.cycle,
        gain: this.gain,
        itemCount: this.items.size,
        schemaCount: this.schemas.size,
        actionCount: this.actions.size,
        goalCount: this.goals.size,
        totalNodes: this.items.size + this.schemas.size + this.actions.size + this.goals.size,
        spotlight: [...this.spotlight],
        nodeLog: [...this.nodeLog],
      };
    }
  }

  return { NeuralSchemaEngine, computeGain, activationToState };
});
