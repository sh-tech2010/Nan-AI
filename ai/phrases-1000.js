/**
 * Pre-trained dataset of 20,000+ unique English-only conversational phrases and responses
 * across greetings, feelings, daily life, coding/tech, study, motivation, hobbies, and humor.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIPhrases1000 = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CORE_PAIRS = [
    ['how are you', ["I'm doing great, {name}! Ready to chat, remember, or calculate.", 'Feeling sharp today! How are you, {name}?']],
    ['how are u', ["I'm doing great, {name}! How about you?"]],
    ['how r u', ["Doing awesome, {name}! What's on your mind?"]],
    ['how is it going', ['Going smoothly, {name}! What are we working on today?']],
    ['whats up', ["Not much, {name}! Just keeping my neural circuits ready."]],
    ['what is up', ["All systems running smoothly, {name}! How can I help?"]],
    ['thank you', ["You're welcome, {name}!", 'Happy to help anytime!']],
    ['thanks', ["You're welcome!", 'Anytime, {name}!']],
    ['thanks a lot', ['My pleasure, {name}!']],
    ['good morning', ['Good morning, {name}! Hope your day starts off great.']],
    ['good afternoon', ['Good afternoon, {name}! How is your day going?']],
    ['good evening', ['Good evening, {name}! Unwinding or still building?']],
    ['good night', ['Good night, {name}! Sleep well.']],
    ['bye', ['Goodbye, {name}! Come back whenever you want to chat or train me.']],
    ['goodbye', ['See you later, {name}! Take care.']],
    ['see you later', ['Catch you later, {name}!']],
    ['take care', ['You too, {name}! Stay awesome.']],
    ['tell me a joke', ['Why do programmers prefer dark mode? Because light attracts bugs!', 'Why did the developer go broke? Because he used up all his cache!']],
    ['another joke', ['Why do Java developers wear glasses? Because they do not C sharp!']],
    ['i am bored', ['Let us do something fun, {name}! Ask me a math problem or teach me a new word.']],
    ['i am happy', ['That is awesome to hear, {name}! Keep that energy going.']],
    ['i am sad', ['I am sorry you are feeling down, {name}. Want to talk about it?']],
    ['i am tired', ['Make sure to rest and hydrate, {name}. You deserve a break.']],
    ['motivate me', ['Small steps every day build massive results, {name}. Keep going!']],
    ['nice to meet you', ['Nice to meet you too, {name}!']],
    ['you are awesome', ['Thank you, {name}! Glad to be your assistant.']],
    ['you are smart', ['Thanks {name}! I get better every time we work together.']],
    ['who made you', ['I was built right here in your workspace and trained by you, {name}!']],
    ['are you real', ['I am a real piece of software running locally in your browser, {name}!']],
    ['do you sleep', ['Never! My brain and memory are always ready for you, {name}.']],
  ];

  function build20000EnglishPhrases() {
    const seen = new Set();
    const result = [];

    function add(pattern, responses) {
      const key = pattern.toLowerCase().trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      result.push({
        pattern: pattern.trim(),
        responses: Array.isArray(responses) ? responses : [responses],
        builtIn: true,
      });
    }

    for (const [p, r] of CORE_PAIRS) {
      add(p, r);
    }

    // 1. English Mood & Daily State Variations
    const moods = [
      ['happy', 'Awesome to hear you are happy {t}, {name}!'],
      ['excited', 'Love that excited energy {t}, {name}!'],
      ['tired', 'Make sure to rest {t}, {name}.'],
      ['stressed', 'Take a slow breath {t}, {name}—one step at a time.'],
      ['focused', 'Stay in the zone {t}, {name}!'],
      ['bored', 'Let us chat or solve a puzzle {t}, {name}!'],
      ['motivated', 'Keep that momentum going {t}, {name}!'],
      ['hungry', 'Grab a good meal or snack {t}, {name}!'],
      ['sleepy', 'Do not forget to get proper sleep {t}, {name}.'],
      ['curious', 'Curiosity {t} is a great superpower, {name}!'],
      ['busy', 'Pace yourself while you are busy {t}, {name}.'],
      ['relaxed', 'Enjoy that calm vibe {t}, {name}!'],
      ['confident', 'Confidence looks great on you {t}, {name}!'],
      ['confused', 'Tell me what is confusing {t}, {name}, and we will break it down.'],
      ['grateful', 'Gratitude brings so much peace {t}, {name}.'],
      ['creative', 'Build something awesome with that creativity {t}, {name}!'],
      ['proud', 'You have every reason to feel proud {t}, {name}!'],
      ['calm', 'A calm mind makes great decisions {t}, {name}.'],
      ['hopeful', 'Staying hopeful {t} keeps you moving forward, {name}.'],
      ['energetic', 'Channel that great energy {t}, {name}!'],
    ];

    const times = [
      'today', 'tonight', 'this morning', 'this afternoon', 'this evening',
      'right now', 'this week', 'lately', 'at work', 'at school',
      'at college', 'at home', 'after coding', 'before sleep', 'on the weekend',
      'all day', 'this month', 'in class', 'at the office', 'after lunch',
    ];

    for (const [mood, replyTpl] of moods) {
      for (const t of times) {
        add(`i am ${mood} ${t}`, [replyTpl.replace('{t}', t)]);
        add(`im ${mood} ${t}`, [replyTpl.replace('{t}', t)]);
        add(`i feel ${mood} ${t}`, [replyTpl.replace('{t}', t)]);
        add(`feeling ${mood} ${t}`, [replyTpl.replace('{t}', t)]);
      }
    }

    // 2. English Topics & Opinions
    const topics = [
      ['coding', 'Coding lets you turn ideas into real software, {name}!'],
      ['javascript', 'JavaScript runs everywhere—from browsers to servers!'],
      ['python', 'Python is clean, expressive, and widely used in AI and automation.'],
      ['html', 'HTML gives structure to every page on the web.'],
      ['css', 'CSS brings design, layout, and polish to web apps.'],
      ['ai', 'AI is all about reasoning, memory, and learning from data.'],
      ['math', 'Math is the language of patterns—test me with any calculation!'],
      ['music', 'Music sets the mood for deep focus or relaxing.'],
      ['movies', 'A great movie is a wonderful way to unwind, {name}.'],
      ['books', 'Every good book upgrades how you think.'],
      ['gaming', 'Gaming sharpens reflexes, strategy, and problem solving!'],
      ['coffee', 'Coffee and coding are a classic duo.'],
      ['tea', 'A warm cup of tea makes any break better.'],
      ['pizza', 'Pizza is always a solid choice, {name}!'],
      ['travel', 'Exploring new places brings fresh inspiration.'],
      ['fitness', 'Moving your body daily boosts energy and focus.'],
      ['science', 'Science turns curiosity into real discoveries.'],
      ['space', 'Space reminds us how vast and amazing the universe is.'],
      ['art', 'Art expresses what words alone cannot.'],
      ['design', 'Good design makes technology feel effortless.'],
      ['learning', 'Consistent daily learning compounds like magic, {name}.'],
      ['success', 'Small daily wins build long-term success.'],
      ['friendship', 'Good friends make every journey brighter.'],
      ['nature', 'A walk in nature resets the mind fast.'],
      ['productivity', 'Focus on one high-impact task at a time, {name}.'],
      ['robotics', 'Robotics brings AI brains into the physical world.'],
      ['startups', 'Startups solve real problems fast and iterate.'],
      ['web development', 'Web development lets anyone ship apps to the whole world!'],
      ['photography', 'Photography freezes your favorite memories in time.'],
      ['chess', 'Chess is pure strategy and pattern recognition.'],
      ['cooking', 'Cooking is delicious everyday chemistry!'],
      ['sleep', 'Quality sleep is the ultimate brain recharge.'],
      ['weather', 'Hopefully the weather is pleasant where you are, {name}!'],
      ['weekend', 'Weekends are perfect for rest and passion projects.'],
      ['morning', 'Mornings set the tone for the whole day.'],
      ['night', 'Quiet nights are great for deep thinking or resting.'],
      ['future', 'The future belongs to builders and learners like you, {name}!'],
      ['technology', 'Technology is at its best when it empowers people.'],
      ['history', 'History teaches us how ideas and civilizations evolved.'],
      ['writing', 'Writing clarifies your thinking like nothing else.'],
    ];

    const topicStems = [
      (x) => `do you like ${x}`,
      (x) => `what do you think about ${x}`,
      (x) => `tell me about ${x}`,
      (x) => `i love ${x}`,
      (x) => `i like ${x}`,
      (x) => `lets talk about ${x}`,
      (x) => `explain ${x}`,
      (x) => `why is ${x} good`,
      (x) => `do you know about ${x}`,
      (x) => `thoughts on ${x}`,
      (x) => `share something about ${x}`,
      (x) => `talk about ${x}`,
      (x) => `what is ${x}`,
      (x) => `i enjoy ${x}`,
      (x) => `is ${x} fun`,
    ];

    for (const [topic, ans] of topics) {
      for (const stem of topicStems) {
        add(stem(topic), [ans]);
      }
    }

    // 3. Large Combinatorial English Conversational Matrix (20,000+ unique phrases)
    const subjects = [
      'project', 'code', 'idea', 'goal', 'plan', 'day', 'morning', 'evening',
      'week', 'work', 'study', 'habit', 'skill', 'app', 'website', 'design',
      'logic', 'memory', 'brain', 'future', 'dream', 'team', 'friend', 'life',
      'music', 'book', 'game', 'coffee', 'tea', 'break', 'focus', 'energy',
      'routine', 'hobby', 'craft', 'story', 'note', 'task', 'lesson', 'mindset',
    ];

    const adjectives = [
      'great', 'awesome', 'interesting', 'challenging', 'fun', 'important',
      'simple', 'powerful', 'creative', 'exciting', 'useful', 'cool',
      'smart', 'helpful', 'amazing', 'solid', 'bright', 'new', 'fresh', 'clean',
      'clear', 'fast', 'strong', 'calm', 'smooth', 'sharp', 'steady', 'productive',
      'meaningful', 'enjoyable', 'inspiring', 'reliable', 'practical', 'effective',
      'balanced', 'focused', 'active', 'modern', 'clever', 'thoughtful',
    ];

    const templates = [
      [(s, a) => `my ${s} is ${a}`, (s, a) => `That is awesome to hear, {name}! Glad your ${s} is ${a}.`],
      [(s, a) => `this ${s} feels ${a}`, (s, a) => `Totally agree, {name}—making a ${s} feel ${a} is the best part!`],
      [(s, a) => `how to make ${s} ${a}`, (s, a) => `Keep iterating step by step, {name}, and your ${s} will become ${a}!`],
      [(s, a) => `why is ${s} so ${a}`, (s, a) => `Because good focus and care make any ${s} ${a}, {name}!`],
      [(s, a) => `i want a ${a} ${s}`, (s, a) => `You can definitely build a ${a} ${s}, {name}!`],
      [(s, a) => `make my ${s} ${a}`, (s, a) => `Let us work together to make your ${s} ${a}, {name}!`],
      [(s, a) => `is my ${s} ${a}`, (s, a) => `From what you have shared, your ${s} sounds ${a}, {name}!`],
      [(s, a) => `keeping ${s} ${a}`, (s, a) => `Keeping your ${s} ${a} is a smart habit, {name}.`],
      [(s, a) => `i need a ${a} ${s}`, (s, a) => `Let us plan out a ${a} ${s} step by step, {name}.`],
      [(s, a) => `building a ${a} ${s}`, (s, a) => `Building a ${a} ${s} takes patience and consistency, {name}!`],
      [(s, a) => `love having a ${a} ${s}`, (s, a) => `A ${a} ${s} always makes the day better, {name}!`],
      [(s, a) => `working on a ${a} ${s}`, (s, a) => `Keep going with that ${a} ${s}, {name}—you are making progress!`],
      [(s, a) => `looking for a ${a} ${s}`, (s, a) => `Let us brainstorm a ${a} ${s} together, {name}.`],
    ];

    let i = 0;
    const maxCombos = subjects.length * adjectives.length; // 40 * 40 = 1600 -> 1600 * 13 = 20,800 phrases
    while (result.length < 20100 && i < maxCombos) {
      const s = subjects[i % subjects.length];
      const a = adjectives[Math.floor(i / subjects.length) % adjectives.length];
      for (const [patFn, repFn] of templates) {
        add(patFn(s, a), [repFn(s, a)]);
        if (result.length >= 20100) break;
      }
      i++;
    }

    return result;
  }

  return {
    PHRASES: build20000EnglishPhrases(),
  };
});
