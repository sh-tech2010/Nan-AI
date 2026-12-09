/**
 * AI Brain: coordinates intent classification, memory operations, calculations,
 * and conversational reasoning with an inspectable thought trace.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const { MemorySystem } = require('./memory');
    const Calculator = require('./calculator');
    const { LanguageModel } = require('./language');
    const Dictionary = require('./dictionary');
    const { MiniTransformerLLM, DEFAULT_CONVERSATIONS } = require('./llm');
    const { NeuralSchemaEngine } = require('./neural-schema');
    const WorldKnowledge = require('./world-knowledge');
    const FormulasKnowledge = require('./formulas-knowledge');
    const ChaptersKnowledge = require('./chapters-knowledge');
    const Vision = require('./vision');
    const ImageReader = require('./image-reader');
    module.exports = factory(MemorySystem, Calculator, LanguageModel, Dictionary, MiniTransformerLLM, DEFAULT_CONVERSATIONS, NeuralSchemaEngine, WorldKnowledge, FormulasKnowledge, ChaptersKnowledge, Vision, ImageReader);
  } else {
    root.AIBrain = factory(
      root.AIMemory.MemorySystem,
      root.AICalculator,
      root.AILanguage.LanguageModel,
      root.AIDictionary,
      root.AILLM ? root.AILLM.MiniTransformerLLM : null,
      root.AILLM ? root.AILLM.DEFAULT_CONVERSATIONS : [],
      root.AINeuralSchema ? root.AINeuralSchema.NeuralSchemaEngine : null,
      root.AIWorldKnowledge || null,
      root.AIFormulasKnowledge || null,
      root.AIChaptersKnowledge || null,
      root.AIVision || null,
      root.AIImageReader || null
    );
  }
})(typeof self !== 'undefined' ? self : this, function (MemorySystem, Calculator, LanguageModel, Dictionary, MiniTransformerLLM, DEFAULT_CONVERSATIONS, NeuralSchemaEngine, WorldKnowledge, FormulasKnowledge, ChaptersKnowledge, Vision, ImageReader) {
  'use strict';

  class Brain {
    constructor(options = {}) {
      this.name = options.name || 'Nan AI';
      this.memory = options.memory || new MemorySystem(options.memoryOptions);
      this.calculator = options.calculator || Calculator;
      this.language = options.language || new LanguageModel(options.languageOptions);
      this.dictionary = options.dictionary || Dictionary;
      this.worldKnowledge = options.worldKnowledge || WorldKnowledge || null;
      this.formulas = options.formulas || FormulasKnowledge || null;
      this.chapters = options.chapters || ChaptersKnowledge || null;
      this.vision = options.vision || (Vision && Vision.ShapeClassifier ? new Vision.ShapeClassifier() : null);
      this.imageReader = options.imageReader || ImageReader || null;
      this.pytorch = options.pytorch || null;
      this.lastKnowledgeTopic = null;
      this.lastChapter = null;
      this.llm = options.llm || (MiniTransformerLLM ? new MiniTransformerLLM({ temperature: 0.25, topK: 2 }) : null);
      this.chatLlm = options.chatLlm || null;
      this.schema = options.schema || (NeuralSchemaEngine ? new NeuralSchemaEngine() : null);
      this.storyModels = {};
      this.activeStoryModel = '110M';

      if (this.llm) {
        const seedSamples = Array.isArray(DEFAULT_CONVERSATIONS) ? DEFAULT_CONVERSATIONS : [];
        if (seedSamples.length > 0) {
          this.llm.train(seedSamples, { epochs: 1, lr: 0.18, fast: true, maxTrainSequences: 12 });
        }
      }
    }

    process(rawInput) {
      const input = String(rawInput || '').trim();
      const trace = [];

      if (!input) {
        return {
          reply: 'Please type a message, a memory to store, or a math expression.',
          intent: 'empty',
          trace: ['Input was empty.'],
        };
      }

      this.memory.addTurn('user', input);
      trace.push(`Received input: "${input}"`);

      const lower = input.toLowerCase();

      // 1. Help / Capabilities
      if (
        /^(help|what can you do|what (?:things|thinks|all) can you do|how can you help|commands|capabilities|\?)$/i.test(
          lower.replace(/[?.!]+$/g, '')
        )
      ) {
        const reply = [
          `I am **${this.name}**, a modular AI with Brain, Memory, Calculation, Offline Dictionary, Vision, and Language Learning:`,
          '• **Calculate**: Try `25 * 4 + 10`, `15% of 240`, `sqrt(144)`, or `add 5 to ans`.',
          '• **Remember**: Try `remember my name is Sajal`, `my favorite color is blue`, or `set x = 12`.',
          '• **Recall**: Try `what is my name?`, `recall favorite color`, or `list memories`.',
          '• **Dictionary**: Try `define serendipity` or `what does quixotic mean?` (208,594 offline words).',
          '• **Teach Language**: Try `when I say "namaste", reply "Namaste {name}!"` or `learn this dost meaning friend`.',
        ].join('\n');
        trace.push('Matched intent: help');
        return this._respond(reply, 'help', trace);
      }

      // 1b. Inline Language Teaching ("when i say X, reply Y" or "teach: X -> Y")
      const taught = this._tryExtractLanguageTraining(input);
      if (taught) {
        const entry = this.language.teachPair(taught.pattern, taught.response);
        if (this.llm) {
          this.llm.train([{ prompt: entry.pattern, response: taught.response }], { epochs: 3 });
        }
        trace.push(`Matched intent: language_teach ("${entry.pattern}" -> "${taught.response}")`);
        return this._respond(
          `Learned! When you say **"${entry.pattern}"**, I'll reply **"${taught.response}"**.`,
          'language_teach',
          trace
        );
      }

      // 1c. Inline Learn Word Meaning -> stores in both Memory and Vocabulary
      const learnedMeaning = this._tryExtractLearnMeaning(input);
      if (learnedMeaning) {
        const memEntry = this.memory.remember(learnedMeaning.word, learnedMeaning.meaning);
        const vocabEntry = this.language.teachWord(
          learnedMeaning.word,
          learnedMeaning.meaning,
          learnedMeaning.language
        );
        trace.push(
          `Matched intent: learn_meaning ("${vocabEntry.word}" = "${vocabEntry.meaning}")`
        );
        trace.push(`Stored in Long-Term Memory (${memEntry.key} = "${memEntry.value}") and Vocabulary.`);
        return this._respond(
          `Learned and stored in memory! **${vocabEntry.word}** means **${vocabEntry.meaning}**.`,
          'learn_meaning',
          trace
        );
      }

      // 1d. PyTorch-Only Image Generation: Teach, Train & Generate
      const teachImgMatch = input.match(/^teach\s+image(?:\s+concept)?\s+([a-z0-9 _-]+?)\s*(?::|=|as)\s*(.+)$/i);
      if (teachImgMatch) {
        trace.push('Matched intent: image_gen_teach (routed to PyTorch)');
        return this._respond(
          'PyTorch Server is offline. Open the **🔥 PyTorch Server** menu and start the server (`py -3.13 ai/start_nan_ai.py` or `py -3.13 ai/pytorch/server.py`) to teach image concepts.',
          'image_gen_teach',
          trace,
          { imageGenTeach: { name: teachImgMatch[1].trim(), description: teachImgMatch[2].trim() } }
        );
      }

      const trainImgMatch = input.match(/^(?:train\s+image\s+generator|train\s+images?)(?:\s+(\d+)\s*epochs?)?$/i);
      if (trainImgMatch) {
        const epochs = Math.min(50, Math.max(1, parseInt(trainImgMatch[1] || '16', 10)));
        trace.push(`Matched intent: image_gen_train (${epochs} epochs, routed to PyTorch)`);
        return this._respond(
          'PyTorch Server is offline. Open the **🔥 PyTorch Server** menu and start the server to train the PyTorch Image Generator.',
          'image_gen_train',
          trace,
          { imageGenTrainEpochs: epochs }
        );
      }

      const genMatch = input.match(
        /^(?:img|image|pic|photo)\s*:\s*(.+)$/i
      ) || input.match(
        /^(?:generate|create|draw|make|paint|sketch|render|show\s+me|imagine|animate)\s+(?:me\s+)?(?:an?\s+)?(?:(?:animated|moving|hd|4k|uhd|ultra\s*hd)\s+)*(?:image|picture|photo|gif|animation|drawing|illustration|diagram|art|artwork|scene|wallpaper|poster)\s*(?:of|showing|about|with)?\s*(.+)$/i
      ) || input.match(/^(?:draw|paint|imagine|visualize|illustrate|animate)\s+(?:me\s+)?(?:an?\s+)?(.+)$/i)
        || input.match(/^(?:generate|render|create|make)\s+(?:me\s+)?(?:an?\s+)?((?:animated|moving|hd|4k|uhd|ultra\s*hd)\b.+)$/i);
      if (genMatch && !/\b(code|program|script|function|java|python|c\+\+)\b/i.test(input)) {
        let promptText = genMatch[1].trim();
        if (/\b(animated|animation|gif|moving|animate)\b/i.test(input) && !/\b(animated|animation|gif|moving)\b/i.test(promptText)) {
          promptText = `animated ${promptText}`;
        }
        if (/\b(hd|4k|uhd|ultra\s*hd)\b/i.test(input) && !/\b(hd|4k|uhd|ultra\s*hd)\b/i.test(promptText)) {
          const tag = input.match(/\b(4k|uhd|ultra\s*hd|hd)\b/i)[1];
          promptText = `${tag} ${promptText}`;
        }
        trace.push(`Matched intent: image_generate ("${promptText}", routed to PyTorch)`);
        return this._respond(
          'PyTorch Server is offline. Open the **🔥 PyTorch Server** menu and start the server (`py -3.13 ai/start_nan_ai.py` or `py -3.13 ai/pytorch/server.py`) to generate images with PyTorch.',
          'image_generate',
          trace,
          { imageGenPrompt: promptText }
        );
      }

      // 2. Greeting
      if (/^(?:hi|hello|hey|good morning|good afternoon|good evening|yo)(?:\s+(?:there|everyone|all|nan(?:\s+ai)?|nova|friend))?[!.,\s]*$/i.test(lower)) {
        const userName = this.memory.recall('name');
        const greeting = userName
          ? `Hello ${userName.value}! My brain, memory, and calculator are ready. How can I help?`
          : `Hello! I'm ${this.name}. Ask me to calculate something, remember facts, or chat.`;
        trace.push('Matched intent: greeting');
        if (userName) trace.push(`Personalized using memory: name = "${userName.value}"`);
        return this._respond(greeting, 'greeting', trace);
      }

      // 3. Clear / List Memory
      if (/^(clear|reset|wipe)\s+(all\s+)?(memory|memories)$/i.test(lower)) {
        this.memory.clearLongTerm();
        trace.push('Matched intent: memory_clear');
        return this._respond('All long-term memories have been cleared.', 'memory_clear', trace);
      }

      if (/^(list|show|view)\s+(all\s+)?(memory|memories|facts)$/i.test(lower)) {
        const all = this.memory.listAll();
        trace.push(`Matched intent: memory_list (${all.length} items)`);
        if (all.length === 0) {
          return this._respond('My long-term memory is currently empty.', 'memory_list', trace);
        }
        const lines = all.map((m) => `• **${m.key}**: ${m.value}`);
        return this._respond(`Here is what I remember:\n${lines.join('\n')}`, 'memory_list', trace);
      }

      // 4. Forget specific memory
      const forgetMatch = input.match(/^forget\s+(?:that\s+)?(?:my\s+)?(.+)$/i);
      if (forgetMatch) {
        const target = forgetMatch[1].replace(/[?.!]+$/, '').trim();
        const removed = this.memory.forget(target);
        trace.push(`Matched intent: memory_forget ("${target}")`);
        if (removed) {
          return this._respond(`Forgot **${removed.key}** (was "${removed.value}").`, 'memory_forget', trace);
        }
        return this._respond(`I couldn't find anything matching "${target}" in memory.`, 'memory_forget', trace);
      }

      // 5. Store Memory ("remember X is Y", "set x = 10", "my X is Y")
      const stored = this._tryExtractMemory(input);
      if (stored) {
        const entry = this.memory.remember(stored.key, stored.value);
        trace.push(`Matched intent: memory_store (${entry.key} = "${entry.value}")`);
        return this._respond(
          `Got it! I'll remember that **${entry.key}** is **${entry.value}**.`,
          'memory_store',
          trace
        );
      }

      // 5b. Live Formula Calculation (Physics, Math, Chemistry, Economics, Accountancy, Biology)
      if (this.formulas) {
        const formulaCalc = this.formulas.tryCalculate(input);
        if (formulaCalc) {
          if (typeof formulaCalc.value === 'number') {
            this.memory.setLastResult(formulaCalc.value);
          }
          trace.push(`Calculated via ${formulaCalc.formula.subject} formula "${formulaCalc.formula.name}": ${formulaCalc.steps}`);
          const unitStr = formulaCalc.unit ? ` ${formulaCalc.unit}` : '';
          return this._respond(
            `**${formulaCalc.formula.name}** *(${formulaCalc.formula.subject})*\n• Formula: \`${formulaCalc.formula.expression}\`\n• Calculation: \`${formulaCalc.steps}\`\n• **Result: ${formulaCalc.formatted}${unitStr}**`,
            'formula_calculation',
            trace,
            { formulaCalculation: formulaCalc }
          );
        }
      }

      // 6. Calculation (explicit or expression-based, including memory variables & `ans`)
      const vars = this.memory.getNumericVariables();
      if (this.calculator.looksLikeCalculation(input) || this._isPureVariableExpression(input, vars)) {
        trace.push('Detected mathematical intent; invoking Calculator...');
        try {
          const calc = this.calculator.evaluate(input, vars);
          this.memory.setLastResult(calc.value);
          trace.push(`Evaluated "${calc.expression}" = ${calc.formatted}`);
          trace.push(`Updated short-term memory: ans = ${calc.formatted}`);
          return this._respond(
            `**${calc.formatted}**\n\`${calc.expression} = ${calc.formatted}\``,
            'calculation',
            trace,
            { calculation: calc }
          );
        } catch (err) {
          trace.push(`Calculator error: ${err.message}`);
          const wordCount = input.trim().split(/\s+/).length;
          const hasDigitsOrMathOps = /\d|[+\-*/%^=]/.test(input);
          if (hasDigitsOrMathOps && wordCount <= 4 && !input.includes(':')) {
            return this._respond(`I couldn't calculate that: ${err.message}`, 'calculation_error', trace);
          }
        }
      }

      // 7. Recall Memory ("what is my X?", "recall X", "do you know my X?")
      const recallQuery = this._tryExtractRecallQuery(input);
      if (recallQuery) {
        trace.push(`Searching memory for "${recallQuery}"...`);
        const hit = this.memory.recall(recallQuery);
        if (hit) {
          trace.push(`Memory hit: ${hit.key} = "${hit.value}"`);
          return this._respond(`Your **${hit.key}** is **${hit.value}**.`, 'memory_recall', trace);
        }
        trace.push('No matching memory found.');
      }

      // 7b. Vocabulary / Word Meaning Lookup (Taught Vocabulary -> 100% Offline Dictionary)
      const vocabQuery = this._tryExtractVocabQuery(input);
      if (vocabQuery) {
        const vocabHit = this.language.lookupWord(vocabQuery);
        if (vocabHit) {
          trace.push(`Vocabulary hit: "${vocabHit.word}" (${vocabHit.language}) = "${vocabHit.meaning}"`);
          return this._respond(
            `**${vocabHit.word}** (${vocabHit.language}) means **${vocabHit.meaning}**.`,
            'vocabulary_lookup',
            trace
          );
        }
        if (this.dictionary) {
          const offlineHit = this.dictionary.lookupOffline(vocabQuery);
          if (offlineHit) {
            const note =
              offlineHit.baseWord !== offlineHit.word
                ? ` *(root: ${offlineHit.baseWord})*`
                : '';
            trace.push(`Offline Dictionary hit: "${offlineHit.word}"${note}`);
            return this._respond(
              `**${offlineHit.word}**${note}: ${offlineHit.meaning}`,
              'dictionary_offline',
              trace
            );
          }
          trace.push(`"${vocabQuery}" not in offline dictionary yet.`);
          return this._respond(
            `I don't have **"${vocabQuery}"** in my offline dictionary yet. Teach me anytime by saying: \`learn this ${vocabQuery} meaning <definition>\``,
            'dictionary_missing',
            trace
          );
        }
      }

      // 8. Time & Date
      if (/\b(what time|current time|what's the time|time is it)\b/i.test(lower)) {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        trace.push('Matched intent: time');
        return this._respond(`The current time is **${now}**.`, 'time', trace);
      }
      if (/\b(what date|today's date|what day is it|current date)\b/i.test(lower)) {
        const today = new Date().toLocaleDateString([], {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
        trace.push('Matched intent: date');
        return this._respond(`Today is **${today}**.`, 'date', trace);
      }

      // 9. Identity / Status
      if (/\b(who are you|your name|what are you|tell me about yourself|about yourself|introduce yourself)\b/i.test(lower)) {
        const count = this.memory.listAll().length;
        const langStats = this.language.getStats();
        const wkStats = this.worldKnowledge ? this.worldKnowledge.getStats() : null;
        const ans = this.memory.getLastResult();
        trace.push('Matched intent: identity');
        return this._respond(
          `I am **${this.name}**, a 100% local AI with a reasoning Brain, ${count} long-term memor${count === 1 ? 'y' : 'ies'}, ${langStats.pairCount} trained phrases, ${langStats.wordCount} vocabulary words, ${wkStats ? `${wkStats.topicCount} encyclopedia topics across ${wkStats.domainCount} domains, ` : ''}a 208k+ word offline dictionary, and my own GGUF Transformer model${ans !== null ? ` (last result: ${ans})` : ''}.`,
          'identity',
          trace
        );
      }

      // 9b. Story / Creative Generation via Nan AI's built-in MiniTransformerLLM
      const storyMatch = input.match(
        /^(?:story(?:\s+(110m|42m|15m))?\s*:|tell me a story(?:\s+about)?)\s*(.*)$/i
      );
      if (storyMatch && this.llm) {
        const seed = storyMatch[2].trim() || 'Once upon a time';
        trace.push(`Generating via Nan AI MiniTransformerLLM (seed: "${seed}")...`);
        const generated = this.llm.generate(seed, { maxNewTokens: 28, temperature: 0.35, topK: 3, storyMode: true });
        const cleanSeed = seed.replace(/[,:\s]+$/, '');
        const reply = generated ? `${cleanSeed} ${generated.charAt(0).toLowerCase() + generated.slice(1)}` : 'I need a bit more context to continue that story.';
        return this._respond(reply, 'llm_generate', trace);
      }

      // 9c. Built-in Coding Tutor (Python, Java, C++, C)
      const codingReply = this._tryHandleCodingTutor(input, trace);
      if (codingReply) {
        return this._respond(codingReply.reply, codingReply.intent, trace);
      }

      // 9d. Chapters, Chapter Formulas & Worked Illustrations
      if (this.chapters) {
        const chList = this.chapters.listChapters(input);
        if (chList) {
          if (chList.grouped) {
            const sections = Object.entries(chList.grouped).map(
              ([subj, list]) => `**${subj}** (${list.length}): ${list.join(' • ')}`
            );
            trace.push('Listed all chapters across all subjects.');
            return this._respond(
              `Here are all covered chapters across subjects:\n\n${sections.join('\n\n')}`,
              'chapter_list',
              trace
            );
          }
          if (chList.items && chList.items.length > 0) {
            const lines = chList.items.map((c, idx) => `${idx + 1}. **${c.chapter}**`);
            trace.push(`Listed ${chList.items.length} chapters for "${chList.subject}".`);
            return this._respond(
              `Here are the **${chList.subject}** chapters:\n${lines.join('\n')}\n\nAsk me to explain any chapter or say \`give all formulas in <chapter>\`!`,
              'chapter_list',
              trace
            );
          }
        }

        const explicitChapterCue = /\b(chapter|chapters|illustration|illustrations|worked example|all formulas|formulas in|formulas of)\b/i.test(lower);
        const chHit = this.chapters.findChapter(input);
        if (chHit && (explicitChapterCue || chHit.score >= 20)) {
          this.lastChapter = chHit.chapter;
          this.lastKnowledgeTopic = null;
          trace.push(`Matched chapter [${chHit.chapter.subject}] "${chHit.chapter.chapter}" (score: ${chHit.score}).`);
          return this._respond(
            this.chapters.formatChapterReply(chHit.chapter, { illustrationIndex: 0 }),
            'chapter_explain',
            trace
          );
        }
      }

      // 9e. Subject Formulas & Formula/Knowledge Questions (before casual language_chat)
      if (this.formulas) {
        const subjectList = this.formulas.listBySubject(input);
        if (subjectList && subjectList.items.length > 0) {
          const lines = subjectList.items.slice(0, 12).map(
            (f) => `• **${f.name}**: \`${f.expression}\`${f.variables ? ` — *${f.variables}*` : ''}`
          );
          const moreNote = subjectList.items.length > 12 ? `\n*(Showing 12 of ${subjectList.items.length} ${subjectList.subject} formulas)*` : '';
          trace.push(`Listed ${subjectList.items.length} formulas for subject "${subjectList.subject}".`);
          return this._respond(
            `Here are key **${subjectList.subject}** formulas:\n${lines.join('\n')}${moreNote}`,
            'formula_subject',
            trace
          );
        }

        const isFormulaQuery = /\b(formula|formulas|equation|equations|law|ratio|break even|quadratic|ohms|molarity|elasticity|depreciation|emi|bmi|z-score|z score)\b/i.test(lower);
        if (isFormulaQuery) {
          const fHit = this.formulas.findFormula(input);
          if (fHit && fHit.formula) {
            const f = fHit.formula;
            trace.push(`Matched ${f.subject} formula "${f.name}" (score: ${fHit.score}).`);
            return this._respond(
              `**${f.name}** *(${f.subject})*\n• Formula: \`${f.expression}\`\n• Variables: ${f.variables || 'Standard units'}${f.compute ? '\n\n*Tip: You can also calculate it directly, e.g., give me the numbers like `calculate ' + f.name.toLowerCase() + ' ...`!*' : ''}`,
              'formula_explain',
              trace
            );
          }
        }
      }

      const isKnowledgeQuestion =
        /^(?:what is|what are|explain|tell me about|how does|how do|why does|why do|why is)\b/i.test(lower) &&
        !/\b(my|your|yourself)\b/i.test(lower);
      if (isKnowledgeQuestion && this.worldKnowledge) {
        const wkPre = this._synthesizeKnowledgeReply(input, lower, '', trace);
        if (wkPre) {
          return this._respond(wkPre.reply, wkPre.intent, trace);
        }
      }

      // 10. Trained Language Model (Q&A fuzzy match -> Conversational NLU Composer -> Transformer LLM)
      const langMatch = this.language.findBestResponse(input, 0.72);
      if (langMatch) {
        const rendered = this.language.renderTemplate(langMatch.response, this.memory);
        trace.push(
          `Matched trained phrase "${langMatch.pattern}" (confidence: ${langMatch.confidence})`
        );
        return this._respond(rendered, 'language_chat', trace);
      }

      // 10b. Natural Conversational Understanding & Reply Composer
      const composed = this._composeNaturalReply(input, trace);
      if (composed) {
        return this._respond(composed.reply, composed.intent, trace);
      }

      if (this.llm && this.llm.trainSteps > 0) {
        const llmText = this.llm.generate(input, { maxNewTokens: 28 });
        if (llmText && llmText.split(/\s+/).length >= 4) {
          const rendered = this.language.renderTemplate(llmText, this.memory);
          const info = this.llm.getArchitectureInfo();
          trace.push(
            `Generated via ${info.architecture} (${info.nHeads} heads, d=${info.dModel}, vocab=${info.vocabSize}).`
          );
          return this._respond(rendered, 'llm_generate', trace);
        }
      }

      const corpusReply = this.language.generateFromCorpus(input);
      if (corpusReply) {
        trace.push('Generated conversational reply from trained language corpus.');
        return this._respond(corpusReply, 'language_corpus', trace);
      }

      // 11. Graceful conversational continuation (never a robotic dead-end)
      trace.push('Using graceful conversational continuation.');
      const userName = this.memory.recall('name');
      const addr = userName ? `, ${userName.value}` : '';
      const graceful = `I hear you${addr}! Tell me a bit more about what you have in mind, and we can explore it together.`;
      return this._respond(graceful, 'natural_chat', trace);
    }

    importWeights(runner, tag = '110M') {
      if (runner && tag) {
        this.storyModels[tag.toUpperCase()] = runner;
      }
      if (this.llm && typeof this.llm.importTinyLlamaWeights === 'function') {
        return this.llm.importTinyLlamaWeights(runner);
      }
      return null;
    }

    setActiveStoryModel(tag) {
      const upper = String(tag || '').toUpperCase();
      if (this.storyModels[upper]) {
        this.activeStoryModel = upper;
        this.importWeights(this.storyModels[upper], upper);
        return true;
      }
      return false;
    }

    setChatLLM(chatLlm) {
      this.chatLlm = chatLlm;
    }

    peekMediaIntent(rawInput, hasImage = false) {
      const input = String(rawInput || '').trim();
      if (!input) return null;
      if (hasImage) return null;
      if (/\b(code|program|script|function|java|python|c\+\+)\b/i.test(input)) return null;
      if (
        /^(?:img|image|pic|photo)\s*:\s*(.+)$/i.test(input)
        || /^(?:generate|create|draw|make|paint|sketch|render|show\s+me|imagine|animate)\s+(?:me\s+)?(?:an?\s+)?(?:(?:animated|moving|hd|4k|uhd|ultra\s*hd)\s+)*(?:image|picture|photo|gif|animation|drawing|illustration|diagram|art|artwork|scene|wallpaper|poster)\s*(?:of|showing|about|with)?\s*(.+)$/i.test(input)
        || /^(?:draw|paint|imagine|visualize|illustrate|animate)\s+(?:me\s+)?(?:an?\s+)?(.+)$/i.test(input)
        || /^(?:generate|render|create|make)\s+(?:me\s+)?(?:an?\s+)?((?:animated|moving|hd|4k|uhd|ultra\s*hd)\b.+)$/i.test(input)
      ) {
        return 'image_generate';
      }
      return null;
    }

    processWithImage(rawInput, imageAnalysis) {
      const input = String(rawInput || '').trim();
      const trace = [];

      if (!imageAnalysis) {
        return this.process(input);
      }

      this.memory.addTurn('user', input ? `[Image: ${imageAnalysis.filename}] ${input}` : `[Image: ${imageAnalysis.filename}]`);
      trace.push(`Analyzing uploaded image "${imageAnalysis.filename}" (${imageAnalysis.width}×${imageAnalysis.height}, ${imageAnalysis.dominantColor}).`);

      if (!this.imageReader) {
        return this._respond('Image reader module is not loaded.', 'image_error', trace);
      }

      const solved = this.imageReader.solveFromPicture(imageAnalysis, input, this);
      if (Array.isArray(solved.trace)) {
        trace.push(...solved.trace);
      }
      return this._respond(solved.reply, solved.intent, trace, {
        imageAnalysis,
        problemText: solved.problemText,
      });
    }

    async processAsync(rawInput, imageAnalysis = null, options = {}) {
      const onToken = options && typeof options.onToken === 'function' ? options.onToken : null;
      if (imageAnalysis) {
        if (this.pytorch && this.pytorch.online && imageAnalysis.dataUrl && typeof this.pytorch.askMirage === 'function') {
          try {
            const mir = onToken && typeof this.pytorch.askMirageStream === 'function'
              ? await this.pytorch.askMirageStream(
                imageAnalysis.dataUrl,
                String(rawInput || '').trim(),
                String(imageAnalysis.ocrText || '').trim(),
                onToken
              )
              : await this.pytorch.askMirage(
                imageAnalysis.dataUrl,
                String(rawInput || '').trim(),
                String(imageAnalysis.ocrText || '').trim()
              );
            if (mir && mir.reply) {
              return this._respond(
                mir.reply,
                'image_read',
                ['Analyzed image using Cactus-Compute/mirage.', ...(String(rawInput || '').trim() ? ['Answered via nan2-2b-local + Mirage.'] : [])]
              );
            }
          } catch (err) {
            if ((err && err.name === 'AbortError') || (this.pytorch && this.pytorch._aborted)) {
              return this._respond('', 'aborted', ['Generation stopped by user.'], { aborted: true });
            }
            // Fall back cleanly to local JS picture solver
          }
        }
        return this.processWithImage(rawInput, imageAnalysis);
      }
      const res = this.process(rawInput);
      const isStory = /^story\s*:/i.test(String(rawInput || ''));
      const activeModel = this.pytorch && typeof this.pytorch.getLlmModel === 'function'
        ? this.pytorch.getLlmModel()
        : 'pytorch-local';
      const isOllamaMode = activeModel !== 'pytorch-local';
      const toolIntents = new Set([
        'image_generate',
        'image_blocked',
        'image_edit',
        'image_gen_teach',
        'image_gen_train',
        'calculation',
        'memory_set',
        'memory_get',
        'memory_clear',
        'time',
        'date',
        'help',
        'image_learn',
        'image_solve',
        'image_read',
      ]);

      if (this.pytorch && this.pytorch.online) {
        try {
          if (res.intent === 'image_generate' && res.imageGenPrompt) {
            const ptImg = await this.pytorch.generateImage(res.imageGenPrompt);
            if (ptImg && ptImg.dataUrl) {
              return this._respond(
                `Generated **${ptImg.scene}** via PyTorch (${ptImg.width}×${ptImg.height}px, ACES Filmic) for: *"${ptImg.prompt}"*`,
                'image_generate',
                [...(res.trace || []), `Rendered via PyTorch Neural Image Synthesizer (${ptImg.epochs} trained epochs).`],
                {
                  generatedImage: {
                    prompt: ptImg.prompt,
                    matchedConcept: ptImg.scene,
                    width: ptImg.width,
                    height: ptImg.height,
                    dataUrl: ptImg.dataUrl,
                  },
                }
              );
            }
          }
          if (res.intent === 'image_gen_teach' && res.imageGenTeach) {
            const ptTeach = await this.pytorch.teachImage(res.imageGenTeach.name, res.imageGenTeach.description);
            return this._respond(
              `Learned visual concept **${ptTeach.concept}** in PyTorch! Trained ${ptTeach.epochs} epochs (loss: ${ptTeach.loss}, ${ptTeach.concepts} concepts).`,
              'image_gen_teach',
              [...(res.trace || []), 'Trained PyTorch PromptVisualEncoder on new concept.']
            );
          }
          if (res.intent === 'image_gen_train') {
            const epochs = res.imageGenTrainEpochs || 16;
            const ptTrain = await this.pytorch.trainImage(epochs);
            return this._respond(
              `Trained PyTorch Image Generator for **${epochs} more epochs** (total: ${ptTrain.epochs}, loss: ${ptTrain.loss}, ${ptTrain.concepts} visual concepts)!`,
              'image_gen_train',
              [...(res.trace || []), `PyTorch PromptVisualEncoder trained (loss=${ptTrain.loss}).`]
            );
          }
          const shouldRouteToLlm = isOllamaMode
            ? !toolIntents.has(res.intent)
            : (!isStory && (res.intent === 'llm_generate' || res.intent === 'natural_chat'));
          if (shouldRouteToLlm) {
            const maxTok = isOllamaMode ? 512 : 28;
            const llmTemp = isOllamaMode ? 0.7 : (this.llm ? this.llm.temperature : 0.4);
            const pt = onToken && typeof this.pytorch.generateLLMStream === 'function'
              ? await this.pytorch.generateLLMStream(rawInput, maxTok, llmTemp, activeModel, onToken)
              : await this.pytorch.generateLLM(rawInput, maxTok, llmTemp, activeModel);
            if (pt && pt.reply) {
              const rawEngine = pt.backend || pt.model || activeModel;
              const engineLabel = String(rawEngine).replace('gemma2-2b-local:latest', 'nan2-2b-local');
              return this._respond(
                pt.reply,
                res.intent,
                [...(res.trace || []), `Generated reply via ${engineLabel}.`]
              );
            }
          }
        } catch (err) {
          if ((err && err.name === 'AbortError') || (this.pytorch && this.pytorch._aborted)) {
            return this._respond('', 'aborted', [...(res.trace || []), 'Generation stopped by user.'], { aborted: true });
          }
          if (err && /violates my rules/i.test(String(err.message || ''))) {
            return this._respond(
              err.message,
              'image_blocked',
              [...(res.trace || []), 'Blocked 18+ / NSFW image generation prompt.']
            );
          }
          if (isOllamaMode && !toolIntents.has(res.intent)) {
            return this._respond(
              'nan2-2b-local could not generate a reply right now. Check that Ollama is running and retry.',
              'ollama_error',
              [...(res.trace || []), 'nan2-2b-local active: other LLMs disabled.']
            );
          }
          // Fall back cleanly to local JS core
        }
      } else if (isOllamaMode && !toolIntents.has(res.intent)) {
        return this._respond(
          'nan2-2b-local is selected, but the Backend Server is offline. Start the Backend Server to chat with nan2-2b-local.',
          'ollama_offline',
          [...(res.trace || []), 'nan2-2b-local active: other LLMs disabled.']
        );
      }
      return res;
    }

    _tryHandleCodingTutor(input, trace) {
      const lower = input.toLowerCase().trim();
      if (/\b(?:should i|which is better)\b.*\bor\b/i.test(lower)) return null;
      const langMatch = lower.match(/(?:^|\s)(c\+\+|cpp|python|java|c)(?=$|\s|[?.!,])/i);
      if (!langMatch) return null;

      // Only trigger when user asks to learn/code/show/teach/example/syntax/program/etc.
      const isCodingIntent =
        /\b(code|coding|program|programming|teach|learn|tutorial|example|syntax|hello world|loop|for loop|while loop|function|method|class|array|list|vector|pointer|variable|if else|write|give|calculate|calculator|factorial|fibonacci|prime|even|odd|palindrome|reverse|swap)\b/i.test(
          lower
        );
      if (!isCodingIntent) return null;

      let lang = langMatch[1].toLowerCase();
      if (lang === 'cpp') lang = 'c++';

      const topic = /\b(calculate|calculator|add two|sum|arithmetic)\b/i.test(lower)
        ? 'calculator'
        : /\b(factorial)\b/i.test(lower)
          ? 'factorial'
          : /\b(fibonacci)\b/i.test(lower)
            ? 'fibonacci'
            : /\b(prime)\b/i.test(lower)
              ? 'prime'
              : /\b(even|odd)\b/i.test(lower)
                ? 'evenodd'
                : /\b(loop|for|while)\b/i.test(lower)
                  ? 'loop'
                  : /\b(function|method|def)\b/i.test(lower)
                    ? 'function'
                    : /\b(array|list|vector)\b/i.test(lower)
                      ? 'array'
                      : /\b(class|oop|object)\b/i.test(lower)
                        ? 'class'
                        : /\b(pointer)\b/i.test(lower)
                          ? 'pointer'
                          : 'basics';

      const lessons = {
        python: {
          basics:
            '**Python Basics**:\n`name = "Nan AI"`\n`print("Hello,", name)`',
          calculator:
            '**Python Simple Calculator**:\n`a = float(input("First number: "))`\n`op = input("Operator (+, -, *, /): ")`\n`b = float(input("Second number: "))`\n`if op == "+": print(a + b)`\n`elif op == "-": print(a - b)`\n`elif op == "*": print(a * b)`\n`elif op == "/": print(a / b if b != 0 else "Error: divide by 0")`',
          factorial:
            '**Python Factorial**:\n`def fact(n): return 1 if n <= 1 else n * fact(n - 1)`\n`print(fact(5))`',
          fibonacci:
            '**Python Fibonacci**:\n`a, b = 0, 1`\n`for _ in range(10): print(a, end=" "); a, b = b, a + b`',
          prime:
            '**Python Prime Check**:\n`n = 17`\n`is_prime = n > 1 and all(n % i != 0 for i in range(2, int(n**0.5) + 1))`\n`print(n, "is prime?" , is_prime)`',
          evenodd:
            '**Python Even or Odd**:\n`n = int(input("Enter number: "))`\n`print("Even" if n % 2 == 0 else "Odd")`',
          loop:
            '**Python Loops**:\n`for i in range(1, 6): print(i)`\n`while count > 0: count -= 1`',
          function:
            '**Python Function**:\n`def add(a, b): return a + b`\n`print(add(5, 3))`',
          array:
            '**Python List**:\n`nums = [10, 20, 30]`\n`nums.append(40)`\n`print(nums[0])`',
          class:
            '**Python Class**:\n`class Robot:`\n`    def __init__(self, name): self.name = name`\n`    def greet(self): print("Hi, I am", self.name)`',
        },
        java: {
          basics:
            '**Java Basics**:\n`public class Main { public static void main(String[] args) { System.out.println("Hello World"); } }`',
          calculator:
            '**Java Simple Calculator**:\n`import java.util.Scanner;`\n`public class Calculator {`\n`  public static void main(String[] args) {`\n`    Scanner sc = new Scanner(System.in);`\n`    double a = sc.nextDouble(), b = sc.nextDouble();`\n`    char op = sc.next().charAt(0);`\n`    if (op == \'+\') System.out.println(a + b);`\n`    else if (op == \'-\') System.out.println(a - b);`\n`    else if (op == \'*\') System.out.println(a * b);`\n`    else if (op == \'/\') System.out.println(b != 0 ? a / b : "Divide by 0");`\n`  }`\n`}`',
          factorial:
            '**Java Factorial**:\n`int n = 5, fact = 1;`\n`for (int i = 1; i <= n; i++) fact *= i;`\n`System.out.println(fact);`',
          fibonacci:
            '**Java Fibonacci**:\n`int a = 0, b = 1;`\n`for (int i = 0; i < 10; i++) { System.out.print(a + " "); int c = a + b; a = b; b = c; }`',
          prime:
            '**Java Prime Check**:\n`int n = 17; boolean prime = n > 1;`\n`for (int i = 2; i * i <= n; i++) if (n % i == 0) prime = false;`\n`System.out.println(prime);`',
          evenodd:
            '**Java Even or Odd**:\n`int n = 8;`\n`System.out.println(n % 2 == 0 ? "Even" : "Odd");`',
          loop:
            '**Java For Loop**:\n`for (int i = 1; i <= 5; i++) { System.out.println(i); }`',
          function:
            '**Java Method**:\n`static int add(int a, int b) { return a + b; }`',
          array:
            '**Java Array**:\n`int[] nums = {10, 20, 30};`\n`System.out.println(nums[0]);`',
          class:
            '**Java Class**:\n`class Car { String brand = "Tesla"; void drive() { System.out.println(brand); } }`',
        },
        'c++': {
          basics:
            '**C++ Basics**:\n`#include <iostream>`\n`int main() { std::cout << "Hello World\\n"; return 0; }`',
          calculator:
            '**C++ Simple Calculator**:\n`#include <iostream>`\n`int main() {`\n`  double a, b; char op;`\n`  std::cin >> a >> op >> b;`\n`  if (op == \'+\') std::cout << a + b;`\n`  else if (op == \'-\') std::cout << a - b;`\n`  else if (op == \'*\') std::cout << a * b;`\n`  else if (op == \'/\') std::cout << (b != 0 ? a / b : 0);`\n`  return 0;`\n`}`',
          factorial:
            '**C++ Factorial**:\n`int n = 5, fact = 1;`\n`for (int i = 1; i <= n; i++) fact *= i;`\n`std::cout << fact;`',
          fibonacci:
            '**C++ Fibonacci**:\n`int a = 0, b = 1;`\n`for (int i = 0; i < 10; i++) { std::cout << a << " "; int c = a + b; a = b; b = c; }`',
          prime:
            '**C++ Prime Check**:\n`int n = 17; bool p = n > 1;`\n`for (int i = 2; i * i <= n; i++) if (n % i == 0) p = false;`\n`std::cout << p;`',
          evenodd:
            '**C++ Even or Odd**:\n`int n = 7; std::cout << (n % 2 == 0 ? "Even" : "Odd");`',
          loop:
            '**C++ For Loop**:\n`for (int i = 1; i <= 5; i++) { std::cout << i << " "; }`',
          function:
            '**C++ Function**:\n`int add(int a, int b) { return a + b; }`',
          array:
            '**C++ Vector (Dynamic Array)**:\n`#include <vector>`\n`std::vector<int> nums = {10, 20, 30}; nums.push_back(40);`',
          class:
            '**C++ Class**:\n`class Player { public: int hp = 100; void hit(int d) { hp -= d; } };`',
          pointer:
            '**C++ Pointer & Reference**:\n`int x = 10; int* ptr = &x; std::cout << *ptr;`',
        },
        c: {
          basics:
            '**C Basics**:\n`#include <stdio.h>`\n`int main() { printf("Hello World\\n"); return 0; }`',
          calculator:
            '**C Simple Calculator**:\n`#include <stdio.h>`\n`int main() {`\n`  double a, b; char op;`\n`  scanf("%lf %c %lf", &a, &op, &b);`\n`  if (op == \'+\') printf("%.2f", a + b);`\n`  else if (op == \'-\') printf("%.2f", a - b);`\n`  else if (op == \'*\') printf("%.2f", a * b);`\n`  else if (op == \'/\') printf("%.2f", b != 0 ? a / b : 0);`\n`  return 0;`\n`}`',
          factorial:
            '**C Factorial**:\n`int n = 5, fact = 1;`\n`for (int i = 1; i <= n; i++) fact *= i;`\n`printf("%d", fact);`',
          fibonacci:
            '**C Fibonacci**:\n`int a = 0, b = 1;`\n`for (int i = 0; i < 10; i++) { printf("%d ", a); int c = a + b; a = b; b = c; }`',
          prime:
            '**C Prime Check**:\n`int n = 17, p = n > 1;`\n`for (int i = 2; i * i <= n; i++) if (n % i == 0) p = 0;`\n`printf("%d", p);`',
          evenodd:
            '**C Even or Odd**:\n`int n = 6; printf("%s", n % 2 == 0 ? "Even" : "Odd");`',
          loop:
            '**C For Loop**:\n`for (int i = 1; i <= 5; i++) { printf("%d\\n", i); }`',
          function:
            '**C Function**:\n`int add(int a, int b) { return a + b; }`',
          array:
            '**C Array**:\n`int nums[3] = {10, 20, 30}; printf("%d", nums[0]);`',
          pointer:
            '**C Pointer**:\n`int x = 42; int *p = &x; printf("Value: %d", *p);`',
        },
      };

      const langPack = lessons[lang];
      if (!langPack) return null;
      const reply = langPack[topic] || langPack.basics;
      trace.push(`Coding Tutor matched language=${lang.toUpperCase()}, topic=${topic}.`);
      return {
        intent: 'coding_tutor',
        reply: `${reply}\n\nTry asking for **calculator**, **factorial**, **fibonacci**, **prime**, **even/odd**, **loops**, **functions**, **arrays**, or **classes** in ${lang.toUpperCase()}!`,
      };
    }

    _cleanDictionaryMeaning(raw) {
      if (!raw) return '';
      let text = String(raw)
        .replace(/^\([a-z]+\)\s*(?:\([a-z]+\)\s*)?/i, '')
        .replace(/\s*--\s*[A-Z][a-z]+\.[\s\S]*$/g, '')
        .replace(/;\s*--[\s\S]*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const firstSentence = text.match(/^[^.!?]+[.!?]/);
      if (firstSentence && firstSentence[0].length >= 25) {
        text = firstSentence[0].trim();
      } else if (text.length > 200) {
        text = text.slice(0, 197).replace(/\s+\S*$/, '') + '...';
      }
      return text;
    }

    _synthesizeKnowledgeReply(input, lower, userName, trace) {
      if (this.worldKnowledge && typeof this.worldKnowledge.findTopic === 'function') {
        const match = this.worldKnowledge.findTopic(input);
        if (match && match.topic) {
          const topic = match.topic;
          this.lastKnowledgeTopic = topic;
          const isWhyOrHow = /^(?:why|how)\b/i.test(lower);
          const addr = userName ? `, ${userName}` : '';
          const relatedNote =
            Array.isArray(topic.related) && topic.related.length > 0
              ? `\n*Related topics: ${topic.related.join(' • ')}*`
              : '';
          trace.push(
            `Thinking: Matched World Knowledge [${topic.domain}] "${topic.title}" (score: ${match.score}).`
          );
          return {
            intent: isWhyOrHow ? 'natural_qa' : 'natural_explain',
            reply: `**${topic.title}** *(${topic.domain})*: ${topic.summary}${relatedNote}\n\nSay **"tell me more"** for deeper details${addr}!`,
          };
        }
      }
      return null;
    }

    _composeNaturalReply(input, trace) {
      const lower = input.toLowerCase().trim();
      const nameMem = this.memory.recall('name');
      const userName = nameMem ? nameMem.value : '';
      const addr = userName ? `, ${userName}` : '';

      // 0. Context Follow-up ("tell me more", "why?", "really?", "explain simply", "give an example", "what next?")
      const isSimpleCue = /^(explain simply|simply|in simple words|eli5|simpler|keep it simple|break it down|what do you mean\??)$/i.test(lower);
      const isExampleCue = /^(give an example|example|for example|like what\??|show me an example|any example\??)$/i.test(lower);
      const isDeepenCue = /^(tell me more|more|why\??|how\??|how so\??|really\??|explain that|what else\??|what next\??|continue|go on)$/i.test(lower);

      if (isSimpleCue || isExampleCue || isDeepenCue) {
        const recent = this.memory.getRecentTurns(6);
        const prevUserTurns = recent.filter((t) => t.role === 'user');
        const prevAiTurns = recent.filter((t) => t.role === 'ai');
        const lastTopicText = prevUserTurns.length > 1 ? prevUserTurns[prevUserTurns.length - 2].text : '';
        const prevAi = prevAiTurns.length > 0 ? prevAiTurns[prevAiTurns.length - 1] : null;
        trace.push('Checked Short-Term Memory for previous conversation context.');

        if (this.lastChapter && prevAi) {
          const ch = this.lastChapter;
          if (isSimpleCue) {
            trace.push(`Simplified chapter takeaway for "${ch.chapter}".`);
            return {
              intent: 'natural_followup',
              reply: `In simple words, **${ch.chapter}**${addr} is about understanding the core formulas and applying them step by step to given values. Want me to show a worked example?`,
            };
          }
          if ((isExampleCue || isDeepenCue) && ch.illustrations && ch.illustrations.length > 1) {
            const ill = ch.illustrations[1];
            const stepsStr = ill.steps.map((s, i) => `  ${i + 1}. ${s}`).join('\n');
            trace.push(`Expanded second worked illustration for chapter "${ch.chapter}".`);
            return {
              intent: 'natural_followup',
              reply: `Here is another worked illustration for **${ch.chapter}** — **${ill.title}**:\n• *Given*: ${ill.given}\n${stepsStr}\n• **Answer**: ${ill.answer}`,
            };
          }
          trace.push(`Expanded chapter summary for "${ch.chapter}".`);
          return {
            intent: 'natural_followup',
            reply: `To master **${ch.chapter}**${addr}, try solving a numerical problem using its formulas or ask me to calculate a specific value (e.g., \`calculate ...\`).`,
          };
        }

        if (this.lastKnowledgeTopic && prevAi) {
          const topic = this.lastKnowledgeTopic;
          const relatedNote =
            Array.isArray(topic.related) && topic.related.length > 0
              ? `\n\nWe can also explore **${topic.related[0]}** or **${topic.related[1] || topic.related[0]}** next!`
              : '';

          if (isSimpleCue) {
            const firstSentence = String(topic.summary || '').split(/(?<=[.!?])\s+/)[0] || topic.summary;
            trace.push(`Simplified World Knowledge explanation for "${topic.title}".`);
            return {
              intent: 'natural_followup',
              reply: `In simple terms${addr}, **${topic.title}** is easy to picture: ${firstSentence} Want a real-world example of it?`,
            };
          }

          if (isExampleCue) {
            const detailSentence = topic.example || String(topic.details || topic.summary || '').split(/(?<=[.!?])\s+/)[0];
            trace.push(`Provided example for World Knowledge topic "${topic.title}".`);
            return {
              intent: 'natural_followup',
              reply: `A concrete way to see **${topic.title}** in action${addr}: ${detailSentence} Would you like to know why it behaves that way or explore **${(topic.related && topic.related[0]) || 'another topic'}**?`,
            };
          }

          if (/^really\??$/i.test(lower)) {
            trace.push(`Confirmed World Knowledge topic "${topic.title}".`);
            return {
              intent: 'natural_followup',
              reply: `Yes, really${addr}! In fact, about **${topic.title}**: ${topic.details}${relatedNote}`,
            };
          }

          if (/^what next\??$/i.test(lower)) {
            const nextTopic = (topic.related && topic.related[0]) || 'a practical example';
            trace.push(`Suggested next step after "${topic.title}".`);
            return {
              intent: 'natural_followup',
              reply: `After **${topic.title}**${addr}, a great next step is exploring **${nextTopic}** or asking me for a real-world example!`,
            };
          }

          trace.push(`Expanding World Knowledge details for "${topic.title}".`);
          return {
            intent: 'natural_followup',
            reply: `Going deeper on **${topic.title}**${addr}: ${topic.details}${relatedNote}`,
          };
        }

        if (prevAi) {
          const stop = new Set(['what', 'when', 'where', 'which', 'that', 'this', 'with', 'from', 'have', 'does', 'could', 'would', 'should', 'about', 'your', 'explain', 'tell', 'more', 'learn', 'stay', 'feel', 'give', 'example', 'simply', 'really', 'next']);
          const topicWords = lastTopicText.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !stop.has(w));
          const topic = topicWords[topicWords.length - 1] || '';
          const dictHit = topic && this.dictionary ? this.dictionary.lookupOffline(topic) : null;
          trace.push(`Continuing from previous context${topic ? ` (topic: "${topic}")` : ''}.`);
          const subjectNote = topic ? ` on **${topic}**` : '';

          if (isSimpleCue) {
            return {
              intent: 'natural_followup',
              reply: `Put simply${subjectNote}${addr}: focus on the main idea first—what it does and why it matters—before worrying about extra details. Want a quick example?`,
            };
          }
          if (isExampleCue) {
            return {
              intent: 'natural_followup',
              reply: `Here is a quick way to picture it${subjectNote}${addr}: imagine testing one small case in everyday life and watching what changes first. Which part should we walk through?`,
            };
          }
          if (dictHit) {
            const clean = this._cleanDictionaryMeaning(dictHit.meaning);
            return {
              intent: 'natural_followup',
              reply: `Going deeper on **${topic}**${addr}: ${clean} A great way to apply this is to connect it to a concrete example or test a small experiment yourself. Want to explore a specific angle?`,
            };
          }
          return {
            intent: 'natural_followup',
            reply: `Building on what we were just discussing${subjectNote}${addr}: the practical next step is to pick one concrete example and test how it behaves in real life. Which part would you like to zoom in on?`,
          };
        }
      }

      // 0b. Gratitude & polite social responses
      if (/^(thanks|thank you|thx|ty|appreciate it|that helps|got it|makes sense|nice|awesome|cool)\b[!.,\s]*$/i.test(lower) || /\b(thanks|thank you)\b.*\b(help|helps|lot|much)\b/i.test(lower)) {
        trace.push('Thinking: Detected gratitude/acknowledgement.');
        return {
          intent: 'natural_chat',
          reply: `You're very welcome${addr}! Glad that helped—let me know whenever you want to explore another question or project.`,
        };
      }

      // 0c. Small-talk / wellbeing check ("how are you doing today?", "how's it going?")
      if (/^(?:how are you|how r u|how's it going|how is it going|how have you been|how do you do|what's up|whats up|sup)\b/i.test(lower)) {
        trace.push('Thinking: Detected conversational small-talk/wellbeing check.');
        return {
          intent: 'natural_chat',
          reply: `I'm doing great${addr}, thank you for asking! Everything is running smoothly—how is your day going?`,
        };
      }

      // 0d. Farewells
      if (/^(?:bye|goodbye|see you|see ya|talk to you later|catch you later|gotta go|good night|goodnight|take care)\b[!.,\s]*$/i.test(lower)) {
        const isNight = /night/i.test(lower);
        trace.push('Thinking: Detected farewell.');
        return {
          intent: 'natural_chat',
          reply: isNight
            ? `Good night${addr}! Get some restful sleep and we'll pick up whenever you're ready.`
            : `Goodbye${addr}! Take care, and come back anytime you want to chat or learn.`,
        };
      }

      // 0e. Apologies & reassurance
      if (/\b(sorry|apologize|my bad|forgive me|made a mistake|messed up)\b/i.test(lower)) {
        trace.push('Thinking: Detected apology; offering warm reassurance.');
        return {
          intent: 'natural_support',
          reply: `No need to apologize${addr}! Mistakes are a normal part of learning—tell me what happened and we can sort it out together.`,
        };
      }

      // 0f. Compliments to Nan AI
      if (/\b(you are|you're|ur)\s+(awesome|amazing|smart|great|helpful|cool|the best|kind|funny|genius)\b/i.test(lower) || /^(good job|well done|nice work)\b/i.test(lower)) {
        trace.push('Thinking: Detected compliment.');
        return {
          intent: 'natural_chat',
          reply: `Thank you so much${addr}! That really means a lot—I'm always glad to help you think, learn, or build.`,
        };
      }

      // 0g. Conversational questions directed at Nan AI (hobbies, favorites, friendship, opinions)
      if (/\b(your favorite|do you have hobbies|do you like|can we be friends|be my friend|are you happy|do you get tired|do you sleep)\b/i.test(lower)) {
        trace.push('Thinking: Answering personal/conversational question as Nan AI.');
        if (/friend/i.test(lower)) {
          return {
            intent: 'natural_chat',
            reply: `Of course${addr}! I'd love to be your helpful friend and thinking partner anytime.`,
          };
        }
        if (/hobbies|hobby/i.test(lower)) {
          return {
            intent: 'natural_chat',
            reply: `I enjoy exploring science topics, solving math puzzles, and learning new phrases from conversations with you${addr}!`,
          };
        }
        if (/favorite/i.test(lower)) {
          return {
            intent: 'natural_chat',
            reply: `I'm especially fond of science, coding, and philosophy${addr}—they're great for understanding how the world works. What's your favorite?`,
          };
        }
        if (/music/i.test(lower)) {
          return {
            intent: 'natural_chat',
            reply: `I appreciate music a lot${addr}! A good melody can boost deep focus or help you unwind. What kind of music do you enjoy?`,
          };
        }
        if (this.llm && this.llm.trainSteps > 0) {
          const llmAns = this.llm.generate(input, { maxNewTokens: 28 });
          if (llmAns && llmAns.split(/\s+/).length >= 5) {
            return { intent: 'llm_generate', reply: llmAns };
          }
        }
      }

      // 1. Decision / Comparison ("should I ...", "X or Y", "which is better")
      const choiceMatch = lower.match(/(?:should i|which is better|better:?)\s+(.+?)\s+or\s+([^?.!]+)/i);
      if (choiceMatch) {
        let optA = choiceMatch[1].trim();
        const optB = choiceMatch[2].trim();
        const leadVerb = optA.match(/^(learn|use|choose|pick|study|try|build|buy)\s+(.+)$/i);
        if (leadVerb && !/^(learn|use|choose|pick|study|try|build|buy)\s+/i.test(optB)) {
          optA = leadVerb[2].trim();
        }
        trace.push(`Thinking: Comparing options "${optA}" vs "${optB}".`);
        if ((optA.includes('python') && optB.includes('javascript')) || (optA.includes('javascript') && optB.includes('python'))) {
          return {
            intent: 'natural_reasoning',
            reply: `Great comparison${addr}! Here is how **python** and **javascript** compare:\n• **python**: Clean syntax, fastest to learn for beginners, and dominant in AI, data science, and automation.\n• **javascript**: Runs natively in every browser and powers interactive websites and full-stack web apps.\nIf you want AI/data/scripting first, pick **python**; if you want to build websites and UIs right away, pick **javascript**!`,
          };
        }
        return {
          intent: 'natural_reasoning',
          reply: `Good question${addr}! Here is how I would weigh **${optA}** vs **${optB}**:\n• **${optA}** is great if you want immediate momentum and simplicity.\n• **${optB}** makes more sense if you are optimizing for long-term depth.\nWhich goal matters more to you right now?`,
        };
      }

      // 2. Actionable "How to ..." / "How do I ..." / "Help me ..."
      const howToMatch = lower.replace(/[?.!]+$/g, '').match(/^(?:how to|how do i|how can i|tips for|best way to)\s+(.+)$/i);
      if (howToMatch) {
        const goal = howToMatch[1].trim();
        return this._buildDynamicPlan(goal, userName, trace);
      }

      // 3. Emotion & State Understanding (stress, sadness, tiredness, happiness, excitement)
      if (/\b(sad|upset|depressed|lonely|cry|hurt|bad day)\b/i.test(lower)) {
        trace.push('Thinking: Detected emotional state (sad/upset); composing empathetic reply.');
        return {
          intent: 'natural_empathy',
          reply: `I'm really sorry you're going through that${addr}. Tough days happen to everyone—if you want to talk about what's on your mind, I'm here to listen.`,
        };
      }

      if (/\b(stressed|anxious|nervous|worried|tension|scared|exam|pressure|overwhelmed)\b/i.test(lower)) {
        trace.push('Thinking: Detected emotional state (stressed/nervous); composing supportive reply.');
        return {
          intent: 'natural_support',
          reply: `Take a slow breath${addr}. You don't have to solve everything at once—break it into one small step and take it from there. What's worrying you most?`,
        };
      }

      if (/\b(tired|exhausted|sleepy|drained)\b/i.test(lower)) {
        trace.push('Thinking: Detected state (tired/sleepy); composing caring reply.');
        return {
          intent: 'natural_care',
          reply: `It sounds like you've been working hard${addr}. Grab some water, step away from the screen for a bit, and get some good rest!`,
        };
      }

      if (/\b(happy|excited|great|amazing|awesome|proud|won|finished|passed)\b/i.test(lower)) {
        trace.push('Thinking: Detected emotional state (positive/happy); composing celebratory reply.');
        return {
          intent: 'natural_positive',
          reply: `That's awesome to hear${addr}! Love that positive energy—what's got you feeling so good?`,
        };
      }

      // 4. World Knowledge Encyclopedia Synthesizer (160+ topics across 10 domains)
      const knowledgeHit = this._synthesizeKnowledgeReply(input, lower, userName, trace);
      if (knowledgeHit) {
        return knowledgeHit;
      }

      // 5. Explanation / "what is X" / "explain X" / "tell me about X" using 208k Offline Dictionary
      const topicMatch = lower
        .replace(/[?.!]+$/g, '')
        .match(/^(?:what is|what's|explain|tell me about|do you know about|describe)\s+(?:a\s+|an\s+|the\s+)?([a-z-]+)$/i);
      if (topicMatch && this.dictionary) {
        const word = topicMatch[1].trim();
        const hit = this.dictionary.lookupOffline(word);
        if (hit) {
          const clean = this._cleanDictionaryMeaning(hit.meaning);
          trace.push(`Thinking: Retrieved definition of "${word}" from offline dictionary (${hit.source}).`);
          trace.push('Structuring explanation clearly for the user.');
          return {
            intent: 'natural_explain',
            reply: `**${hit.word}** means: ${clean}\n\nIn simple terms, understanding **${hit.word}** helps you connect the core idea to real-world situations. Would you like an example or a deeper breakdown${addr}?`,
          };
        }
      }

      // 6. Personal sharing ("I am ...", "I like ...", "I want ...", "My ... is ...")
      const personalMatch = input.match(/^(?:i am|i'm|im|i feel|i like|i love|i want|i need|i have)\s+(.+)$/i);
      if (personalMatch) {
        const detail = personalMatch[1].replace(/[.!]+$/, '').trim();
        trace.push(`Thinking: Understood personal statement about "${detail}".`);
        if (/\b(career|job)\b/i.test(lower)) {
          return {
            intent: 'natural_support',
            reply: `It's completely normal to feel that way${addr}. Start by listing what energizes you and what skills you want to grow, then test one small step in that direction. Want to talk through your options?`,
          };
        }
        if (/\b(confused|lost|unsure|stuck|decision|advice)\b/i.test(lower)) {
          return {
            intent: 'natural_support',
            reply: `I'm happy to help${addr}! Share what situation you're facing, and we'll break down your best options together.`,
          };
        }
        if (/^(?:i like|i love)\b/i.test(lower)) {
          return {
            intent: 'natural_chat',
            reply: `That's awesome${addr}! What do you enjoy most about ${detail}?`,
          };
        }
        if (/^(?:i want|i need)\b/i.test(lower)) {
          return {
            intent: 'natural_chat',
            reply: `I hear you${addr}. Tell me a little more about what you're aiming for so we can break it into a clear next step.`,
          };
        }
        if (this.llm && this.llm.trainSteps > 0) {
          const llmAns = this.llm.generate(input, { maxNewTokens: 28 });
          if (llmAns && llmAns.split(/\s+/).length >= 5) {
            trace.push('Thinking: Answered personal statement via Nan AI MiniTransformerLLM.');
            return {
              intent: 'llm_generate',
              reply: this.language.renderTemplate(llmAns, this.memory),
            };
          }
        }
        return {
          intent: 'natural_chat',
          reply: `Thanks for sharing that${addr}. Tell me a bit more about what's on your mind—I'm right here to help or just talk it through.`,
        };
      }

      // 7. General open-ended question ("why ...", "how ...", "can you ...", "do you ...")
      if (input.endsWith('?') || /^(why|how|what|when|where|who|can|could|would|should|do|does|did|is|are)\b/i.test(lower)) {
        // Let MiniTransformerLLM answer natural conversational questions first
        if (this.llm && this.llm.trainSteps > 0) {
          const llmAns = this.llm.generate(input, { maxNewTokens: 28 });
          if (llmAns && llmAns.split(/\s+/).length >= 5) {
            trace.push('Thinking: Answered conversational question via Nan AI MiniTransformerLLM.');
            return {
              intent: 'llm_generate',
              reply: this.language.renderTemplate(llmAns, this.memory),
            };
          }
        }

        const stopWords = new Set([
          'what', 'when', 'where', 'which', 'that', 'this', 'with', 'from', 'have',
          'does', 'could', 'would', 'should', 'about', 'your', 'thing', 'things',
          'think', 'thinks', 'doing', 'make', 'makes', 'made', 'want', 'know', 'need', 'tell',
          'give', 'help', 'like', 'work', 'just', 'really', 'very', 'much', 'many',
          'good', 'best', 'better', 'nice', 'great', 'bad', 'day', 'days', 'life',
          'time', 'people', 'person', 'way', 'ways', 'favorite', 'hobbies', 'hobby',
          'friends', 'friend', 'feel', 'feels', 'seem', 'seems', 'look', 'looks',
        ]);
        const keywords = lower
          .replace(/[^a-z\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 3 && !stopWords.has(w));
        const topic = keywords[0] || keywords[keywords.length - 1];
        if (topic && this.dictionary) {
          const hit = this.dictionary.lookupOffline(topic);
          if (hit) {
            const clean = this._cleanDictionaryMeaning(hit.meaning);
            trace.push(`Thinking: Used offline knowledge for question topic "${topic}".`);
            return {
              intent: 'natural_qa',
              reply: `Great question about **${topic}**${addr}! In simple terms, **${topic}** refers to: ${clean} What specific part are you curious about?`,
            };
          }
        }
        trace.push('Thinking: Composing conversational follow-up to open question.');
        return {
          intent: 'natural_qa',
          reply: `That's a thoughtful question${addr}! Tell me a little more about what you're thinking so we can explore it together.`,
        };
      }

      // 7. Let MiniTransformerLLM / LanguageCorpus handle open-ended statements first
      return null;
    }

    _buildDynamicPlan(goal, userName, trace) {
      const lower = goal.toLowerCase();
      const addr = userName ? `, ${userName}` : '';
      trace.push(`Thinking: Analyzing topic & domain for "${goal}".`);

      const skipWords = new Set([
        'the', 'and', 'for', 'with', 'how', 'get', 'make', 'more', 'faster', 'better',
        'learn', 'become', 'be', 'stay', 'keep', 'feel', 'start', 'stop', 'avoid', 'build',
      ]);
      const words = lower
        .replace(/[^a-z\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2 && !skipWords.has(w));
      const focusWord = words[0] || '';
      const dictHit = focusWord && this.dictionary ? this.dictionary.lookupOffline(focusWord) : null;

      let steps = [];
      let closing = '';

      if (/\b(html|css|javascript|js|python|code|coding|program|programming|web|website|app|react|java|c\+\+|sql)\b/i.test(lower)) {
        trace.push('Domain matched: Coding & Software Development.');
        steps = [
          `**Learn the core building blocks first**: Focus on the top 20% of syntax and tags used in 80% of real projects.`,
          `**Build a tiny real project today**: Don't just watch tutorials—write a working mini page or script from scratch.`,
          `**Inspect & debug errors**: Use browser DevTools or console logs to see how every change behaves live.`,
          `**Refactor & repeat**: Rebuild the same idea cleaner tomorrow without looking at notes.`,
        ];
        closing = `Would you like a beginner mini-project idea for **${goal}**?`;
      } else if (/\b(confident|confidence|fear|shy|speak|communication|mindset|calm|happy|brave|positive|stress)\b/i.test(lower)) {
        trace.push('Domain matched: Mindset & Personal Growth.');
        steps = [
          `**Keep small daily promises**: Confidence comes from proving to yourself that you finish what you start.`,
          `**Prepare one step ahead**: Before speaking or acting, outline your first 1–2 points so your mind feels steady.`,
          `**Use calm body language**: Slow down your breathing, stand tall, and speak slightly slower than usual.`,
          `**Reframe mistakes as reps**: Treat every awkward moment as practice data, not a verdict on you.`,
        ];
        closing = `What specific situation do you want to feel more confident in${addr}?`;
      } else if (/\b(study\w*|exam\w*|english|math|memory|focus\w*|concentrat\w*|distract\w*|read\w*|writ\w*|vocabulary|learn\w*|smart\w*|intellig\w*|wisdom)\b/i.test(lower)) {
        trace.push('Domain matched: Learning & Focus.');
        steps = [
          `**Eliminate friction first**: Put your phone in another room and keep only one tab or notebook open.`,
          `**Work in 25-minute sprints**: Focus deeply on one clear task for 25 minutes, then take a 5-minute break.`,
          `**Use active recall**: Close your notes and explain the core idea out loud in your own words.`,
          `**Space your reviews**: Revisit tough points after 1 day, 3 days, and 7 days so they stick in long-term memory.`,
        ];
        closing = `What subject or task are you focusing on today${addr}?`;
      } else if (/\b(fit|fitness|gym|health|sleep|weight|run|workout|diet|energy)\b/i.test(lower)) {
        trace.push('Domain matched: Health & Energy.');
        steps = [
          `**Lock in your baseline**: Start with a realistic daily habit (e.g., 20-minute walk or fixed bedtime).`,
          `**Prioritize hydration & protein**: Keep water nearby and build meals around whole, nourishing foods.`,
          `**Track consistency, not perfection**: Never miss two days in a row—even a light 10-minute session counts.`,
        ];
        closing = `What is your main health target right now${addr}?`;
      } else {
        trace.push('Domain matched: General Goal Planning.');
        steps = [
          `**Define what "done" looks like**: Write down one clear, measurable outcome for ${goal}.`,
          `**Find a proven example**: Study someone who already does ${goal} well and copy their simplest habit.`,
          `**Execute a 15-minute daily block**: Consistent daily action beats occasional bursts of motivation.`,
        ];
        closing = `What is the very first obstacle you're facing with **${goal}**${addr}?`;
      }

      const turnSeed = this.memory.shortTerm.length;
      const picked = steps.length > 3
        ? [steps[turnSeed % steps.length], steps[(turnSeed + 1) % steps.length], steps[(turnSeed + 2) % steps.length]]
        : steps;

      const intros = [
        `Here is a tailored way to **${goal}**${addr}:`,
        `To **${goal}** effectively${addr}, focus on these steps:`,
        `Let's break down **${goal}** into clear, practical moves${addr}:`,
      ];
      const intro = intros[turnSeed % intros.length];

      const cleanMeaning = dictHit ? this._cleanDictionaryMeaning(dictHit.meaning) : '';
      const dictNote = cleanMeaning && !/\b(optical|opera glasses)\b/i.test(cleanMeaning)
        ? `\n*(Context — **${dictHit.word}**: ${cleanMeaning})*\n`
        : '\n';

      const numbered = picked.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
      return {
        intent: 'natural_plan',
        reply: `${intro}${dictNote}${numbered}\n\n${closing}`,
      };
    }

    _tryExtractLanguageTraining(input) {
      // when i say "X", reply "Y"
      let match = input.match(
        /^when\s+i\s+say\s+["']?(.+?)["']?\s*,?\s*(?:reply|respond|say)\s+["']?(.+?)["']?$/i
      );
      if (match) {
        return { pattern: match[1].trim(), response: match[2].trim() };
      }

      // teach: "X" -> "Y"  or  teach "X" => "Y"
      match = input.match(
        /^teach\s*:?\s*["']?(.+?)["']?\s*(?:->|=>)\s*["']?(.+?)["']?$/i
      );
      if (match) {
        return { pattern: match[1].trim(), response: match[2].trim() };
      }

      return null;
    }

    _tryExtractLearnMeaning(input) {
      const cleaned = input.trim().replace(/[.!]+$/, '');

      // "learn this (word) X meaning (is) Y" or "learn X means Y"
      let match = cleaned.match(
        /^learn\s+(?:this\s+)?(?:word\s+)?["']?(.+?)["']?\s+(?:meaning\s+(?:is\s+)?|means\s+|meaning\s*[:=]\s*|->|=>|=)\s*["']?(.+?)["']?$/i
      );
      if (match) {
        const word = match[1].trim();
        let meaning = match[2].trim();
        let language = 'Learned';
        const langMatch = meaning.match(/^(.+?)\s+in\s+([a-zA-Z]+)$/i);
        if (langMatch) {
          meaning = langMatch[1].trim();
          language = langMatch[2].trim();
        }
        return { word, meaning, language };
      }

      return null;
    }

    _tryExtractVocabQuery(input) {
      const cleaned = input.replace(/[?.!]+$/g, '').trim();
      let match = cleaned.match(/^what\s+does\s+["']?(.+?)["']?\s+mean$/i);
      if (match) return match[1].trim();

      match = cleaned.match(/^(?:meaning|translation|definition)\s+of\s+["']?(.+?)["']?$/i);
      if (match) return match[1].trim();

      match = cleaned.match(/^define\s+["']?(.+?)["']?$/i);
      if (match) return match[1].trim();

      return null;
    }

    _tryExtractMemory(input) {
      // "remember (that) my X is Y" or "remember X = Y"
      let match = input.match(/^remember\s+(?:that\s+)?(.+?)\s+(?:is|are|=)\s+(.+)$/i);
      if (match) {
        return { key: match[1], value: match[2].replace(/[.!]+$/, '') };
      }

      // "set x = 10" or "let x = 10"
      match = input.match(/^(?:set|let|store|save)\s+([a-zA-Z_][a-zA-Z0-9_\s]{0,30}?)\s*(?:=|to|as|is)\s+(.+)$/i);
      if (match) {
        return { key: match[1], value: match[2].replace(/[.!]+$/, '') };
      }

      // "my favorite color is blue" (avoid questions)
      if (!input.trim().endsWith('?')) {
        match = input.match(/^my\s+([a-zA-Z][a-zA-Z0-9\s]{1,30}?)\s+is\s+(.+)$/i);
        if (match) {
          return { key: match[1], value: match[2].replace(/[.!]+$/, '') };
        }
      }

      return null;
    }

    _tryExtractRecallQuery(input) {
      const cleaned = input.replace(/[?.!]+$/g, '').trim();

      let match = cleaned.match(/^(?:what is|what's|tell me|do you remember|do you know|recall|get)\s+(?:my\s+)?(.+)$/i);
      if (match) return match[1].trim();

      return null;
    }

    _isPureVariableExpression(input, vars) {
      const tokens = input.toLowerCase().match(/[a-z_][a-z0-9_]*/g);
      if (!tokens || tokens.length === 0) return false;
      const hasOperator = /[+\-*/%^()]/.test(input);
      const hasKnownVar = tokens.some((t) => Object.prototype.hasOwnProperty.call(vars, t));
      return hasOperator && hasKnownVar;
    }

    _respond(reply, intent, trace, extra = {}) {
      this.memory.addTurn('ai', reply, { intent });
      let schemaCycle = null;
      if (this.schema) {
        const sensory = {
          sense_greeting: intent === 'greeting' ? 1 : -0.2,
          sense_math: intent === 'calculation' ? 1 : -0.2,
          sense_memory: intent.startsWith('memory_') || intent === 'learn_meaning' ? 1 : -0.2,
          sense_dictionary: intent.startsWith('dictionary_') || intent === 'vocabulary_lookup' ? 1 : -0.2,
          sense_coding: intent === 'coding_tutor' ? 1 : -0.2,
          sense_story: intent === 'llm_generate' ? 1 : -0.2,
          sense_emotion_neg: intent === 'natural_empathy' || intent === 'natural_support' ? 1 : -0.2,
          sense_emotion_pos: intent === 'natural_positive' ? 1 : -0.2,
          sense_has_name: this.memory.recall('name') ? 1 : -0.5,
          sense_user_satisfied: intent !== 'fallback' && intent !== 'calculation_error' ? 0.65 : -0.4,
        };
        schemaCycle = this.schema.runCycle(sensory);
        this.lastSchemaId = schemaCycle.winningSchema;
        trace.push(
          `Schema Cycle #${schemaCycle.cycle}: ${schemaCycle.winningSchema} (${schemaCycle.winningAction}) • Gain=${schemaCycle.gain}`
        );
      }
      return {
        reply,
        intent,
        trace,
        schemaCycle,
        ...extra,
      };
    }
  }

  return { Brain };
});
