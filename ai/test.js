const assert = require('assert');
const { Brain } = require('./brain');
const Calculator = require('./calculator');
const Vision = require('./vision');
const ImageReader = require('./image-reader');

async function runTests() {
  const brain = new Brain({ name: 'Nova' });

  // 1. Calculator tests
  assert.strictEqual(Calculator.evaluate('2 + 3 * 4').value, 14);
  assert.strictEqual(Calculator.evaluate('(2 + 3) * 4').value, 20);
  assert.strictEqual(Calculator.evaluate('sqrt(144) + 2^3').value, 20);
  assert.strictEqual(Calculator.evaluate('15% of 200').value, 30);

  // 2. Brain + Calculation + Short-term `ans` chaining
  const calc1 = brain.process('25 * 4 + 10');
  assert.strictEqual(calc1.intent, 'calculation');
  assert.strictEqual(calc1.calculation.value, 110);

  const calc2 = brain.process('add 40 to ans');
  assert.strictEqual(calc2.intent, 'calculation');
  assert.strictEqual(calc2.calculation.value, 150);

  // 3. Memory store, recall, and variable substitution in calculation
  const mem1 = brain.process('remember my name is Sajal');
  assert.strictEqual(mem1.intent, 'memory_store');

  const recall1 = brain.process('what is my name?');
  assert.strictEqual(recall1.intent, 'memory_recall');
  assert(recall1.reply.includes('Sajal'));

  const mem2 = brain.process('set price = 250');
  assert.strictEqual(mem2.intent, 'memory_store');

  const calcVar = brain.process('10% of price + 5');
  assert.strictEqual(calcVar.intent, 'calculation');
  assert.strictEqual(calcVar.calculation.value, 30);

  // 4. Greeting personalization from memory
  const greet = brain.process('hello');
  assert.strictEqual(greet.intent, 'greeting');
  assert(greet.reply.includes('Sajal'));

  // 5. Forget & clear memory
  const forget = brain.process('forget price');
  assert.strictEqual(forget.intent, 'memory_forget');
  assert.strictEqual(brain.memory.recall('price'), null);

  const clear = brain.process('clear memory');
  assert.strictEqual(clear.intent, 'memory_clear');
  assert.strictEqual(brain.memory.listAll().length, 0);

  // 6. Error handling (division by zero)
  const divZero = brain.process('10 / 0');
  assert.strictEqual(divZero.intent, 'calculation_error');

  // 7. Language learning: inline teaching, fuzzy match, template rendering (English-only)
  brain.process('remember my name is Sajal');
  const teachRes = brain.process('when I say "good luck", reply "Thank you, {name}!"');
  assert.strictEqual(teachRes.intent, 'language_teach');

  const chatRes = brain.process('good luck');
  assert.strictEqual(chatRes.intent, 'language_chat');
  assert.strictEqual(chatRes.reply, 'Thank you, Sajal!');

  // Fuzzy match ("how r u" vs built-in "how are you")
  const fuzzyRes = brain.process('how are u?');
  assert.strictEqual(fuzzyRes.intent, 'language_chat');

  // 8. Vocabulary learning & lookup
  brain.language.teachWord('amigo', 'friend', 'Spanish');
  const vocabRes = brain.process('what does amigo mean?');
  assert.strictEqual(vocabRes.intent, 'vocabulary_lookup');
  assert(vocabRes.reply.includes('friend'));

  // 9. Corpus training & generation
  const stats = brain.language.trainCorpus('I love coding in JavaScript. Coding in JavaScript is fun.');
  assert.strictEqual(stats.sentencesAdded, 2);
  const generated = brain.language.generateFromCorpus('coding');
  assert(typeof generated === 'string' && generated.length > 0);

  // 10. Export / Import JSON round-trip
  const exported = brain.language.exportJSON();
  brain.language.reset();
  const importedStats = brain.language.importJSON(exported);
  assert(importedStats.wordCount >= 1);

  // 11. Verify 20,000+ pre-trained English-only phrases & fast matching
  const totalPairs = brain.language.getStats().pairCount;
  assert(totalPairs >= 20000, `Expected >= 20000 English phrases, got ${totalPairs}`);

  const t0 = Date.now();
  const moodReply = brain.process('i am feeling creative today');
  assert.strictEqual(moodReply.intent, 'language_chat');
  const topicReply = brain.process('this project feels awesome');
  assert.strictEqual(topicReply.intent, 'language_chat');
  const elapsedMs = Date.now() - t0;
  assert(elapsedMs < 350, `Expected fast matching, took ${elapsedMs}ms`);

  // 12. Inline "learn this X meaning Y" stores in both Memory and Vocabulary
  const learnRes = brain.process('learn this dost meaning friend');
  assert.strictEqual(learnRes.intent, 'learn_meaning');
  assert.strictEqual(brain.memory.recall('dost').value, 'friend');
  assert.strictEqual(brain.language.lookupWord('dost').meaning, 'friend');

  const askMeaning = brain.process('what does dost mean?');
  assert.strictEqual(askMeaning.intent, 'vocabulary_lookup');
  assert(askMeaning.reply.includes('friend'));

  // 13. Offline Dictionary lookup (exact + stemmed + prefix)
  const offlineDef = brain.process('define serendipity');
  assert.strictEqual(offlineDef.intent, 'dictionary_offline');
  assert(offlineDef.reply.toLowerCase().includes('luck'));

  const stemmedDef = brain.process('what does algorithms mean?');
  assert.strictEqual(stemmedDef.intent, 'dictionary_offline');
  assert(stemmedDef.reply.toLowerCase().includes('step-by-step'));

  const prefixDef = brain.process('define unhappy');
  assert.strictEqual(prefixDef.intent, 'dictionary_offline');
  assert(prefixDef.reply.length > 20);

  // 14. Combined WordNet (147,982) + Webster's (102,217) offline dictionary lookup
  const dictCount = brain.dictionary.getWordCount();
  assert(dictCount >= 160000, `Expected >= 160000 unique offline dictionary entries, got ${dictCount}`);
  const quixoticDef = brain.process('define quixotic');
  assert.strictEqual(quixoticDef.intent, 'dictionary_offline');
  assert(quixoticDef.reply.length > 20);
  const admonitoryDef = brain.process('what does admonitory mean?');
  assert.strictEqual(admonitoryDef.intent, 'dictionary_offline');
  assert(admonitoryDef.reply.toLowerCase().includes('reproof'));
  const xylophoneDef = brain.process('what does xylophone mean?');
  assert.strictEqual(xylophoneDef.intent, 'dictionary_offline');

  // 15. Unknown/nonsense word prompts user to teach it offline (no network call)
  const missingDef = brain.process('define zzznotarealwordxyz');
  assert.strictEqual(missingDef.intent, 'dictionary_missing');
  assert(missingDef.reply.includes('learn this zzznotarealwordxyz meaning'));

  // 16. Llama-Style GGUF Transformer LLM architecture (fast startup, ready for weight import)
  const llmInfoBefore = brain.llm.getArchitectureInfo();
  assert.strictEqual(
    llmInfoBefore.architecture,
    'Llama-Style GGUF Transformer (RMSNorm + RoPE + GQA + SwiGLU)'
  );
  assert.strictEqual(llmInfoBefore.format, 'GGUF v3');
  assert(llmInfoBefore.parameters > 1000000, `Expected > 1M parameters, got ${llmInfoBefore.parameters}`);
  assert(llmInfoBefore.trainSteps > 0, 'Expected LLM to be pre-trained at startup');
  const startupGen = brain.llm.generate('what can you do', { maxNewTokens: 4 });
  assert(typeof startupGen === 'string' && startupGen.length > 0);

  const ggufExport = brain.llm.exportGGUFHeader();
  const parsedGguf = brain.llm.constructor.parseGGUFHeader(ggufExport.buffer);
  assert.strictEqual(parsedGguf.magic, 'GGUF');
  assert.strictEqual(parsedGguf.version, 3);
  assert.strictEqual(ggufExport.metadata['general.architecture'], 'llama');

  const trainOut = brain.llm.train(
    [
      { prompt: 'hello nova', response: 'hello friend how can i help' },
    ],
    { epochs: 1 }
  );
  assert(typeof trainOut.loss === 'number' && trainOut.loss > 0);
  const llmGen = brain.llm.generate('hello nova', { maxNewTokens: 4 });
  assert(typeof llmGen === 'string' && llmGen.length > 0);

  // 17. Vision Classifier: recognizes all numbers (0-9), letters (A-Z, a-z), shapes & custom training
  const vision = new Vision.ShapeClassifier();
  const vStats = vision.getStats();
  assert(vStats.builtInCount >= 69, `Expected >= 69 built-in shapes/letters/numbers, got ${vStats.builtInCount}`);

  const gridA = Vision.rasterizeBitmap5x7(Vision.FONT_5X7['A']);
  assert.strictEqual(vision.predict(gridA, 1)[0].label, 'A');

  const grid7 = Vision.rasterizeBitmap5x7(Vision.FONT_5X7['7']);
  assert.strictEqual(vision.predict(grid7, 1)[0].label, '7');

  const customGrid = new Float32Array(Vision.GRID_SIZE * Vision.GRID_SIZE).fill(0.5);
  vision.trainSample('CustomWave', customGrid, 'Custom');
  assert.strictEqual(vision.predict(customGrid, 1)[0].label, 'CustomWave');

  // 18. Natural Conversational Understanding (English-only empathy, explanation, personal chat)
  const sadReply = brain.process('I am feeling very stressed about my exam tomorrow');
  assert.strictEqual(sadReply.intent, 'natural_support');
  assert(sadReply.reply.toLowerCase().includes('step'));

  const happyFeel = brain.process('I am so happy today because I finished my project!');
  assert.strictEqual(happyFeel.intent, 'natural_positive');
  assert(happyFeel.reply.toLowerCase().includes('awesome'));

  const explainReply = brain.process('explain gravity');
  assert.strictEqual(explainReply.intent, 'natural_explain');
  assert(explainReply.reply.toLowerCase().includes('gravity'));

  const capabilitiesReply = brain.process('what thinks can you do');
  assert.strictEqual(capabilitiesReply.intent, 'help');

  const planReply = brain.process('how to learn html faster?');
  assert.strictEqual(planReply.intent, 'natural_plan');
  assert(planReply.reply.includes('1.'));

  const confidenceReply = brain.process('how to be confident');
  assert.strictEqual(confidenceReply.intent, 'natural_plan');
  assert.notStrictEqual(planReply.reply, confidenceReply.reply);
  assert(confidenceReply.reply.toLowerCase().includes('confident') || confidenceReply.reply.toLowerCase().includes('promises'));

  const choiceReply = brain.process('should I learn python or javascript?');
  assert.strictEqual(choiceReply.intent, 'natural_reasoning');
  assert(choiceReply.reply.includes('python') && choiceReply.reply.includes('javascript'));

  const followUpReply = brain.process('tell me more');
  assert.strictEqual(followUpReply.intent, 'natural_followup');

  // 18b. Coding Tutor for Python, Java, C++, and C
  const pyRes = brain.process('teach me python function');
  assert.strictEqual(pyRes.intent, 'coding_tutor');
  assert(pyRes.reply.includes('def add'));

  const javaRes = brain.process('how to code in java');
  assert.strictEqual(javaRes.intent, 'coding_tutor');
  assert(javaRes.reply.includes('public static void main'));

  const cppRes = brain.process('c++ vector example');
  assert.strictEqual(cppRes.intent, 'coding_tutor');
  assert(cppRes.reply.includes('std::vector'));

  const cRes = brain.process('c pointer code');
  assert.strictEqual(cRes.intent, 'coding_tutor');
  assert(cRes.reply.includes('printf'));

  const javaCalcRes = brain.process('give a code of java to calculate');
  assert.strictEqual(javaCalcRes.intent, 'coding_tutor');
  assert(javaCalcRes.reply.includes('Scanner'));

  // 19. Local Nan AI MiniTransformerLLM story generation & processAsync()
  const llmInfo = brain.llm.getArchitectureInfo();
  assert.strictEqual(llmInfo.format, 'GGUF v3');

  const storyReply = brain.process('story: Once upon a time');
  assert.strictEqual(storyReply.intent, 'llm_generate');
  assert(storyReply.reply.length > 'Once upon a time'.length, `Expected generated story, got: ${storyReply.reply}`);

  // 20. Local processAsync() stays 100% Nan AI
  const asyncChatRes = await brain.processAsync('what is the meaning of happiness in life?');
  assert(asyncChatRes.intent !== 'chat_llm');
  assert(asyncChatRes.reply && asyncChatRes.reply.length > 0);

  const localMath = await brain.processAsync('12 * 12');
  assert.strictEqual(localMath.intent, 'calculation');
  assert.strictEqual(localMath.calculation.value, 144);

  // 21. McCauley Neural Schema Engine: Item/Schema/Action/Goal nodes, Spotlight, & Gain (Eq. 9.1)
  assert(brain.schema, 'Expected NeuralSchemaEngine to be initialized');
  const schemaSummary = brain.schema.getSummary();
  assert(schemaSummary.totalNodes >= 20, `Expected >= 20 schema nodes, got ${schemaSummary.totalNodes}`);
  assert(schemaSummary.cycle > 0 && schemaSummary.gain >= 0 && schemaSummary.gain <= 1);
  const rewardCycle = brain.schema.applyReward(-1, brain.lastSchemaId);
  assert(rewardCycle.cycle > schemaSummary.cycle);

  // 22. Multimodal Picture Reader, Learner & Solver (100% Local)
  const w = 32;
  const h = 32;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const isCross = Math.abs(x - 16) <= 2 || Math.abs(y - 16) <= 2;
      rgba[i] = isCross ? 20 : 245;
      rgba[i + 1] = isCross ? 20 : 245;
      rgba[i + 2] = isCross ? 20 : 245;
      rgba[i + 3] = 255;
    }
  }
  const analysis1 = ImageReader.analyzePixels(w, h, rgba, {
    vision: brain.vision,
    filename: 'badge.png',
  });
  assert.strictEqual(analysis1.width, 32);
  assert(analysis1.patch16 instanceof Float32Array && analysis1.patch16.length === 256);

  const mathPicAnalysis = ImageReader.analyzePixels(w, h, rgba, {
    vision: brain.vision,
    filename: 'equation.png',
    ocrText: '15 * 4 + 10',
  });
  const solvePicRes = brain.processWithImage('', mathPicAnalysis);
  assert.strictEqual(solvePicRes.intent, 'image_solve');
  assert(solvePicRes.reply.includes('70'), `Expected 70 in picture solution, got: ${solvePicRes.reply}`);

  // 23. PyTorch-Only Image Generator Routing (via processAsync bridge)
  brain.pytorch = {
    online: true,
    teachImage: async (name) => ({ concept: name, epochs: 40, loss: 0.02, concepts: 9 }),
    trainImage: async () => ({ epochs: 56, loss: 0.015, concepts: 9 }),
    generateImage: async (prompt) => ({
      prompt,
      scene: 'sunset_ocean',
      width: 960,
      height: 540,
      epochs: 56,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    }),
  };

  const teachImgGen = await brain.processAsync('teach image concept aurora_sky: glowing green and cyan waves under dark stars');
  assert.strictEqual(teachImgGen.intent, 'image_gen_teach');
  assert(teachImgGen.reply.includes('PyTorch'));

  const trainImgGen = await brain.processAsync('train image generator 5 epochs');
  assert.strictEqual(trainImgGen.intent, 'image_gen_train');

  const genSunset = await brain.processAsync('generate image of sunset over mountains');
  assert.strictEqual(genSunset.intent, 'image_generate');
  assert(genSunset.generatedImage && genSunset.generatedImage.width === 960 && genSunset.generatedImage.dataUrl);

  const genNeural = await brain.processAsync('draw a neural network');
  assert.strictEqual(genNeural.intent, 'image_generate');
  assert(genNeural.generatedImage && genNeural.generatedImage.width > 0);

  console.log(`All Unified AI Brain, Memory, Calculator, Language, Offline Dictionary (208594 words), Local Nan AI LLM (${llmInfo.parameters.toLocaleString()} params), Vision (69 classes), McCauley Neural Schema, Picture Reader/Learner/Solver, Local Image Generator, and Natural Conversation tests passed!`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
