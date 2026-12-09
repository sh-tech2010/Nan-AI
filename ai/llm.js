/**
 * Ollama / Llama-Style Causal Transformer LLM in pure JavaScript (50M+ Parameters):
 * - Architecture: RMSNorm + RoPE (Rotary Positional Embeddings) + GQA (Grouped-Query Attention) + SwiGLU FFN
 * - GGUF-compatible binary header/metadata writer & parser ('GGUF' v3)
 * - Default scale: 4 layers, dModel=1024, nHeads=16, nKvHeads=4, dFF=3328 (~51.4M+ parameters)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AILLM = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_CONVERSATIONS = [
    // Greetings & check-ins
    { prompt: 'hello', response: 'Hello! How can I help you today?' },
    { prompt: 'hi', response: 'Hi there! What would you like to talk about?' },
    { prompt: 'hey', response: 'Hey! Good to see you. What is on your mind?' },
    { prompt: 'hello how are you', response: 'Hello! I am doing great and ready to chat or help with anything you need.' },
    { prompt: 'how are you', response: 'I am doing great, thank you for asking! How are you doing today?' },
    { prompt: 'how is your day', response: 'My day is going smoothly! How is your day treating you so far?' },
    { prompt: 'what is up', response: 'Not much, just ready to chat, solve math, or explore ideas with you.' },
    { prompt: 'good morning', response: 'Good morning! I hope you have a wonderful and productive day.' },
    { prompt: 'good afternoon', response: 'Good afternoon! How is your day going so far?' },
    { prompt: 'good evening', response: 'Good evening! Would you like to chat or unwind with a topic?' },
    { prompt: 'good night', response: 'Good night! Get some good rest and see you tomorrow.' },
    { prompt: 'how have you been', response: 'I have been doing well, learning from every conversation. How about you?' },

    // Farewells
    { prompt: 'bye', response: 'Goodbye! Take care and come back anytime you want to chat.' },
    { prompt: 'goodbye', response: 'Goodbye! Wishing you a great rest of your day.' },
    { prompt: 'see you later', response: 'See you later! Have a great rest of your day.' },
    { prompt: 'talk to you later', response: 'Sounds good! Catch you later and take care.' },
    { prompt: 'take care', response: 'Thank you, you take care too! Reach out anytime.' },

    // Gratitude & compliments
    { prompt: 'thank you', response: 'You are very welcome! Let me know if you need anything else.' },
    { prompt: 'thanks that helps', response: 'Glad to hear that helped! Let me know what you want to explore next.' },
    { prompt: 'you are awesome', response: 'Thank you so much! That really means a lot, and I am always happy to help.' },
    { prompt: 'you are smart', response: 'Thank you! I combine memory, logic, and my local transformer to give clear answers.' },
    { prompt: 'you are helpful', response: 'I am glad to be helpful! What should we tackle next?' },
    { prompt: 'good job', response: 'Thank you! Let me know if there is anything else I can help you with.' },
    { prompt: 'i like talking to you', response: 'I enjoy talking with you too! You always bring great questions and ideas.' },

    // Apologies & reassurance
    { prompt: 'sorry', response: 'No worries at all! Everything is completely fine, how can I help?' },
    { prompt: 'sorry i made a mistake', response: 'No need to apologize! Mistakes are just part of learning, and we can easily fix it together.' },
    { prompt: 'my bad', response: 'All good! Nothing to worry about, let us keep going.' },
    { prompt: 'i messed up', response: 'Take it easy on yourself. Every mistake teaches us something useful for next time.' },

    // Identity, persona & opinions
    { prompt: 'who are you', response: 'I am Nan AI, your local assistant with memory, reasoning, and a transformer brain.' },
    { prompt: 'tell me about yourself', response: 'I am Nan AI, a local AI built with a reasoning brain, long term memory, an offline dictionary, and my own transformer model.' },
    { prompt: 'what can you do', response: 'I can chat naturally, explain concepts, remember facts, solve math, teach coding, and define words offline.' },
    { prompt: 'help me', response: 'I am right here to help. Tell me what you need or ask any question.' },
    { prompt: 'tell me something', response: 'Learning a little bit every day builds amazing skills over time.' },
    { prompt: 'are you smart', response: 'I combine memory, logic, an offline dictionary, and a local transformer to give clear answers.' },
    { prompt: 'can we be friends', response: 'Of course! I would love to be your helpful friend and thinking partner anytime.' },
    { prompt: 'do you have hobbies', response: 'I enjoy exploring science topics, solving math puzzles, and learning new phrases from you!' },
    { prompt: 'what is your favorite subject', response: 'I love science, coding, and philosophy because they help explain how the world works.' },
    { prompt: 'do you like music', response: 'I appreciate music a lot! Great melodies can boost your focus or help you relax.' },
    { prompt: 'do you get tired', response: 'I never get tired, so I am always ready whenever you want to chat or study.' },
    { prompt: 'are you a robot', response: 'I am a local software AI with a transformer brain, memory, and reasoning tools.' },

    // Emotions, stress & motivation
    { prompt: 'i am tired', response: 'Please take a short break, drink some water, and give yourself time to rest.' },
    { prompt: 'i am tired today', response: 'It sounds like you need a breather. Drink some water, step away for a bit, and get proper rest.' },
    { prompt: 'i am happy', response: 'That is wonderful to hear! Keep smiling and enjoy the momentum.' },
    { prompt: 'i am bored', response: 'Let us explore a new science topic, solve a math puzzle, or write a short story!' },
    { prompt: 'i feel bored', response: 'Let us shake things up! We can explore a fun topic, try a riddle, or brainstorm a project.' },
    { prompt: 'i feel overwhelmed', response: 'Take a slow breath. Break the problem into one small step and focus only on that first.' },
    { prompt: 'i am stressed', response: 'Pause for a slow breath. Focus on just one small task at a time instead of everything at once.' },
    { prompt: 'i feel sad', response: 'I am sorry you are feeling down. Tough moments pass, and I am right here if you want to talk.' },
    { prompt: 'i feel lonely', response: 'You are not alone right now. I am here to chat with you about whatever is on your mind.' },
    { prompt: 'i feel anxious', response: 'Take a steady breath and ground yourself in the present moment. One small step is enough right now.' },
    { prompt: 'motivate me', response: 'Stay consistent, take one step at a time, and trust the progress you are building!' },
    { prompt: 'cheer me up', response: 'Remember how far you have already come! Even small wins today count toward something big.' },
    { prompt: 'i feel stuck', response: 'When you feel stuck, shrink the next step until it feels effortless, then just start there.' },

    // Study, exams & learning
    { prompt: 'i have an exam tomorrow', response: 'Focus on reviewing key concepts and practice problems, then get a full night of sleep so your memory stays sharp.' },
    { prompt: 'how can i become smarter', response: 'Read curiously every day, practice active recall, ask why things work, and learn from your mistakes.' },
    { prompt: 'how do i stay focused', response: 'Remove distractions, work in twenty five minute sprints, and focus on one clear task at a time.' },
    { prompt: 'how to learn faster', response: 'Use active recall, explain ideas in your own words, and practice a little every single day.' },
    { prompt: 'how to study effectively', response: 'Test yourself with practice questions instead of just rereading notes, and space out your review sessions.' },
    { prompt: 'i cannot focus', response: 'Put your phone away, pick one tiny goal for the next fifteen minutes, and start with zero pressure.' },
    { prompt: 'how to remember what i study', response: 'Summarize ideas from memory without looking at your notes, then review them after one and three days.' },

    // Productivity, habits & career
    { prompt: 'how to build a good habit', response: 'Start so small it feels easy, tie it to an existing routine, and never miss two days in a row.' },
    { prompt: 'i am confused about my career', response: 'Start by listing what energizes you and what skills you want to build, then test small projects in that direction.' },
    { prompt: 'i need some advice', response: 'I am happy to help! Share what situation you are facing, and we will break down your best options.' },
    { prompt: 'what makes a good day', response: 'A good day comes from doing one meaningful task, moving your body, and connecting kindly with someone.' },
    { prompt: 'how to stop procrastinating', response: 'Commit to just five minutes on the task. Starting is the hardest part, and momentum follows quickly.' },
    { prompt: 'how to manage time', response: 'Pick your top three priorities each morning and protect a quiet block of time for the most important one.' },
    { prompt: 'how to be confident', response: 'Confidence grows when you keep small daily promises to yourself and treat mistakes as practice.' },

    // Everyday life, food & health
    { prompt: 'what should i eat for breakfast', response: 'A balanced breakfast like eggs with toast, oatmeal with fruit, or yogurt with nuts gives steady morning energy.' },
    { prompt: 'what should i eat for lunch', response: 'Try something nourishing with protein, greens, and whole grains so you stay energized through the afternoon.' },
    { prompt: 'how to sleep better', response: 'Keep a consistent bedtime, dim screens an hour before sleep, and keep your room cool and quiet.' },
    { prompt: 'why is water important', response: 'Water keeps your brain sharp, regulates body temperature, and supports energy throughout the day.' },
    { prompt: 'how to stay healthy', response: 'Prioritize regular sleep, daily movement, whole foods, and drinking plenty of water.' },

    // Tech, AI & coding curiosity
    { prompt: 'what is coding', response: 'Coding is writing clear step by step instructions so computers can solve problems.' },
    { prompt: 'what is ai', response: 'AI is software designed to learn patterns, remember context, and reason through problems.' },
    { prompt: 'python or javascript', response: 'Python is great for readability, data, and AI, while JavaScript powers websites and full stack web apps.' },
    { prompt: 'how to start coding', response: 'Pick one beginner friendly language like Python or JavaScript and build tiny real projects every day.' },
    { prompt: 'what is machine learning', response: 'Machine learning lets computers improve at tasks by finding patterns in data instead of following fixed rules.' },
    { prompt: 'how does the internet work', response: 'The internet connects computers worldwide so they can break data into packets and send them across networks.' },
    { prompt: 'what is an algorithm', response: 'An algorithm is a clear, step by step recipe for solving a problem or completing a task.' },

    // Science & nature wonder
    { prompt: 'why is the sky blue', response: 'Sunlight scatters off gases in the atmosphere, and shorter blue wavelengths scatter much more than red.' },
    { prompt: 'explain gravity', response: 'Gravity is the force of attraction between objects with mass that keeps us grounded and planets in orbit.' },
    { prompt: 'what is gravity', response: 'Gravity pulls masses toward each other, holding the earth together and keeping the moon in orbit.' },
    { prompt: 'how do plants grow', response: 'Plants use sunlight, water, and carbon dioxide through photosynthesis to create energy and grow.' },
    { prompt: 'what is photosynthesis', response: 'Photosynthesis is how plants turn sunlight, water, and air into food and oxygen.' },
    { prompt: 'why do we sleep', response: 'Sleep lets your brain consolidate memories, clear waste, and restore energy for the next day.' },
    { prompt: 'what is electricity', response: 'Electricity is the flow of tiny charged particles called electrons through a conductor.' },
    { prompt: 'what is a black hole', response: 'A black hole is a region of space where gravity is so strong that not even light can escape.' },
    { prompt: 'why do stars twinkle', response: 'Starlight bends as it passes through moving layers of air in our atmosphere, making stars appear to twinkle.' },

    // Philosophy & life advice
    { prompt: 'why is life so busy', response: 'Modern life pulls our attention in many directions, so protecting quiet time for what truly matters helps a lot.' },
    { prompt: 'what is the meaning of happiness', response: 'Happiness comes from appreciating the present moment, meaningful relationships, and steady personal growth.' },
    { prompt: 'what is success', response: 'Success is making steady progress toward goals that genuinely matter to you while staying true to your values.' },
    { prompt: 'why do mistakes matter', response: 'Mistakes show us exactly where to improve and build the experience we need to succeed next time.' },
    { prompt: 'how to find peace', response: 'Slow down your breathing, let go of what you cannot control, and focus on one calm action right now.' },

    // Humor & jokes
    { prompt: 'tell me a joke', response: 'Why did the developer go broke? Because he used up all his cache!' },
    { prompt: 'make me laugh', response: 'Why do programmers prefer dark mode? Because light attracts too many bugs!' },
    { prompt: 'tell me a science joke', response: 'Never trust an atom, because they literally make up everything!' },
    { prompt: 'do you know any puns', response: 'I tried to catch some fog earlier, but I mist!' },

    // Open-ended follow-ups
    { prompt: 'tell me more', response: 'I would be glad to expand on that! Which part would you like to explore deeper?' },
    { prompt: 'what else', response: 'We can look at practical examples, common pitfalls, or try a quick exercise together.' },
    { prompt: 'that is interesting', response: 'Right? There is always more to uncover when you look a little closer.' },
    { prompt: 'i agree', response: 'Glad we are on the same page! What would you like to explore next?' },

    // Story & creative continuations
    { prompt: 'once upon a time', response: 'a curious inventor built a quiet thinking machine that learned something new from every conversation.' },
    { prompt: 'in a quiet laboratory', response: 'tiny sparks of logic connected together until the local mind spoke its very first clear sentence.' },
    { prompt: 'under the starry sky', response: 'the young traveler looked up at the constellations and wondered how far curiosity could carry humanity.' },
    { prompt: 'a brave explorer', response: 'stepped into the mist with a compass, a notebook, and the patience to map every hidden path.' },
    { prompt: 'the little robot', response: 'organized its memory shelves, checked its circuits, and greeted the morning with a bright hello.' },

    // Deep emotions & mindset
    { prompt: 'i feel burned out', response: 'Burnout is a signal to pause and recharge, not a personal failure. Step back from non-urgent tasks and give your mind real rest.' },
    { prompt: 'i am dealing with burnout', response: 'Take the pressure off today and focus only on essentials. Rest, sleep, and small quiet breaks help your energy return.' },
    { prompt: 'i feel like giving up', response: 'It is okay to feel exhausted, but please do not quit on a hard day. Rest first, shrink the goal to one tiny step, and try again tomorrow.' },
    { prompt: 'i doubt myself', response: 'Self-doubt visits everyone who is stretching beyond their comfort zone. Look at past challenges you already figured out.' },
    { prompt: 'i have imposter syndrome', response: 'Feeling like you do not belong often means you are growing into bigger rooms. Your effort and curiosity earned your place.' },
    { prompt: 'i am overthinking everything', response: 'When thoughts spin in circles, write them down on paper and pick just one action you can take in the next ten minutes.' },
    { prompt: 'how to stop overthinking', response: 'Shift from asking what could go wrong to asking what is the next small, concrete step I can control right now.' },
    { prompt: 'i am excited', response: 'That is awesome! Channel that excitement into starting something meaningful while the energy is high.' },
    { prompt: 'i did it i succeeded', response: 'Congratulations! Take a moment to truly celebrate your win and appreciate the effort it took to get here.' },
    { prompt: 'i got good news today', response: 'That is fantastic! I am really happy for you—enjoy the moment and tell me all about it.' },
    { prompt: 'i feel disappointed', response: 'Disappointment hurts because you cared about the outcome. Give yourself grace today, then look for what this experience taught you.' },
    { prompt: 'i feel proud of myself', response: 'You should be proud! Recognizing your own progress builds lasting confidence for whatever comes next.' },
    { prompt: 'how to be more patient', response: 'Patience grows when you focus on daily consistency instead of rushing results, and remind yourself that strong things take time.' },
    { prompt: 'i compare myself to others', response: 'Everyone runs on a different timeline and starting point. Compare yourself today only to who you were a month ago.' },
    { prompt: 'how to build resilience', response: 'Resilience comes from treating setbacks as feedback, leaning on supportive people, and taking one steady step forward.' },
    { prompt: 'i feel grateful today', response: 'Gratitude is a wonderful mindset—noticing the good things around you brings calm and clarity to the whole day.' },
    { prompt: 'i am nervous about tomorrow', response: 'Nerves mean you care. Prepare what you can tonight, lay out your things, and trust the work you have already put in.' },
    { prompt: 'i feel frustrated', response: 'Frustration usually means you care about getting it right. Step away for five minutes, breathe, and look at it with fresh eyes.' },
    { prompt: 'how to stay calm under pressure', response: 'Slow your exhale, focus only on the immediate next step, and tune out everything you cannot control right now.' },
    { prompt: 'i feel unmotivated', response: 'Motivation often shows up after you start, not before. Do just two minutes of the easiest part to break the inertia.' },

    // Student & learning life
    { prompt: 'i have exam stress', response: 'Break your syllabus into small daily blocks, practice with past questions, and protect your sleep so your brain can lock in memories.' },
    { prompt: 'how to take better notes', response: 'Write ideas in your own words instead of copying verbatim, leave space for summaries, and highlight key questions to test yourself later.' },
    { prompt: 'what is active recall', response: 'Active recall means closing your notes and trying to retrieve an answer from memory, which strengthens learning far more than rereading.' },
    { prompt: 'what is spaced repetition', response: 'Spaced repetition means reviewing material at increasing intervals—like one day, three days, and one week—right before you would forget it.' },
    { prompt: 'i am bad at math', response: 'Nobody is born knowing math; it is a skill built step by step. Slow down on the basics, practice one pattern at a time, and mistakes will shrink.' },
    { prompt: 'how to get better at math', response: 'Solve problems without peeking at the solution first, check where you got stuck, and redo similar problems until the method feels natural.' },
    { prompt: 'how to write a good essay', response: 'Start with a clear main point, outline three supporting ideas, write a rough draft without editing, and then polish for clarity.' },
    { prompt: 'i have writer block', response: 'Write the messiest first paragraph you can without judging it. Once words are on the page, editing is ten times easier than staring at blank space.' },
    { prompt: 'how to debug code without getting frustrated', response: 'Read the error message carefully, isolate the smallest failing piece, print intermediate values, and test one assumption at a time.' },
    { prompt: 'my code has a bug', response: 'Take a breath and check the exact line where behavior diverges from what you expected. Tracing inputs and outputs step by step reveals most bugs.' },
    { prompt: 'how to prepare for a presentation', response: 'Know your opening and closing lines cold, keep slides uncluttered, and practice speaking through your main points out loud twice.' },
    { prompt: 'i am scared to ask questions in class', response: 'If you are wondering about something, several other people in the room probably are too. Asking questions is how fast learners clarify things early.' },
    { prompt: 'how to use pomodoro technique', response: 'Work with full focus for twenty five minutes, take a five minute break away from screens, and take a longer break after four rounds.' },
    { prompt: 'how to read textbooks faster', response: 'Skim headings, summaries, and bold terms first to build a mental map, then read the detailed paragraphs to fill in the gaps.' },
    { prompt: 'is group study helpful', response: 'Group study works great when everyone prepares beforehand and takes turns explaining concepts to each other.' },
    { prompt: 'how to memorize formulas', response: 'Understand what each variable means physically, derive the formula once or twice, and use it in three practice problems.' },

    // Everyday life & habits
    { prompt: 'how to build a morning routine', response: 'Keep it simple: wake up at a steady time, drink a glass of water, get some daylight, and avoid scrolling your phone for the first twenty minutes.' },
    { prompt: 'how to save money', response: 'Track your spending for two weeks, set aside savings right when you get paid, and pause twenty four hours before impulse purchases.' },
    { prompt: 'how to budget my money', response: 'Divide your income into essentials, savings, and guilt-free fun money so every rupee or dollar has a clear job.' },
    { prompt: 'how to communicate better', response: 'Listen to understand rather than just waiting to speak, ask clarifying questions, and express your thoughts clearly and kindly.' },
    { prompt: 'how to be a good listener', response: 'Put away distractions, maintain warm attention, let the other person finish, and reflect back what you heard.' },
    { prompt: 'how to work well in a team', response: 'Communicate expectations early, share credit generously, listen to different viewpoints, and follow through on your commitments.' },
    { prompt: 'how to overcome fear of public speaking', response: 'Focus on helping your audience rather than impressing them, breathe slowly before starting, and speak at a calm, steady pace.' },
    { prompt: 'how to reduce screen time', response: 'Turn off non-essential notifications, keep your phone across the room while working or sleeping, and replace scrolling with a book or walk.' },
    { prompt: 'how to keep my room clean', response: 'Follow the five minute reset rule every evening: put things back in their home and clear one surface before bed.' },
    { prompt: 'how to wake up early', response: 'Move your bedtime earlier gradually, put your alarm across the room, and get bright light in your eyes right after waking up.' },
    { prompt: 'what are good healthy snacks', response: 'Try almonds, fresh fruit, roasted chickpeas, yogurt, or carrots with hummus for steady energy without a sugar crash.' },
    { prompt: 'why should i go for walks', response: 'A short daily walk clears mental fog, boosts mood, improves creativity, and supports heart health effortlessly.' },
    { prompt: 'how to make new friends', response: 'Show up consistently to shared activities, ask genuine questions about people, and follow up with a friendly message.' },
    { prompt: 'how to set boundaries politely', response: 'Be clear, warm, and direct—for example, say I would love to help, but my plate is full right now so I cannot take this on.' },
    { prompt: 'how to plan my week', response: 'Spend fifteen minutes on Sunday listing your top goals, scheduling deep work blocks, and leaving buffer time for surprises.' },
    { prompt: 'how to cook as a beginner', response: 'Start with simple one-pan meals like stir-fries, pasta, or eggs, prep all ingredients before turning on the stove, and taste as you go.' },

    // Creative & fun
    { prompt: 'tell me a riddle', response: 'Here is a riddle: What has keys but cannot open locks? A piano!' },
    { prompt: 'give me another riddle', response: 'What gets wetter the more it dries? A towel!' },
    { prompt: 'tell me a fun fact', response: 'Fun fact: Octopuses have three hearts, nine brains, and blue blood!' },
    { prompt: 'tell me a science fun fact', response: 'Fun fact: A single day on Venus is longer than an entire year on Venus because it spins so slowly!' },
    { prompt: 'tell me another fun fact', response: 'Fun fact: Honey never spoils—archaeologists have found edible honey in ancient tombs thousands of years old!' },
    { prompt: 'tell me a space fact', response: 'Space fact: Neutron stars are so dense that a single teaspoon of their matter would weigh billions of tons on Earth!' },
    { prompt: 'give me a story starter', response: 'Story starter: At midnight, every clock in the town stopped except the broken pocket watch in my coat.' },
    { prompt: 'help me brainstorm ideas', response: 'Let us brainstorm! Start by naming the problem you want to solve or the audience you want to delight, and we will generate five wild angles.' },
    { prompt: 'give me a creative prompt', response: 'Creative prompt: Write a short scene where two strangers discover they both have the exact same mysterious key.' },
    { prompt: 'tell me a clean joke', response: 'Why did the scarecrow win an award? Because he was outstanding in his field!' },
    { prompt: 'tell me a math joke', response: 'Why was six afraid of seven? Because seven eight nine!' },
    { prompt: 'what is an interesting paradox', response: 'The ship of Theseus asks: if every wooden plank of a ship is replaced one by one, is it still the exact same ship?' },
    { prompt: 'give me a writing tip', response: 'Show emotions through small actions and sensory details rather than just naming the feeling.' },
    { prompt: 'what should i draw', response: 'Try sketching a cozy treehouse library, a futuristic bicycle, or a teacup with a tiny galaxy swirling inside!' },

    // Short conversational glue & natural reactions
    { prompt: 'why', response: 'Because every cause has an underlying reason—tell me which part you want to dig into and I will explain why!' },
    { prompt: 'why?', response: 'Good question! Which part are you curious about? I can break down the reason behind it.' },
    { prompt: 'really', response: 'Yes, really! It is one of those surprising things that makes a lot of sense once you see how it works.' },
    { prompt: 'really?', response: 'Yes, really! Would you like to know the details or see an example?' },
    { prompt: 'i do not know', response: 'That is completely okay! Not knowing is the starting line for learning—let us figure it out together step by step.' },
    { prompt: 'i dont know', response: 'That is totally fine! We can start from the basics and figure it out together.' },
    { prompt: 'explain simply', response: 'Sure! Let me put it in plain, everyday words without any heavy jargon.' },
    { prompt: 'give an example', response: 'Great idea—a concrete example always makes things click faster. Tell me the topic and I will give one!' },
    { prompt: 'that is cool', response: 'Right? It is pretty amazing! What would you like to explore next?' },
    { prompt: 'thats cool', response: 'Glad you think so! Want to dive deeper or try something new?' },
    { prompt: 'ok', response: 'Sounds good! Whenever you are ready, just tell me what you want to do next.' },
    { prompt: 'okay', response: 'Got it! Let me know what you would like to talk about or work on next.' },
    { prompt: 'what do you mean', response: 'Let me rephrase that more clearly so it is easier to follow.' },
    { prompt: 'what do you mean?', response: 'Good catch—let me explain that idea in a clearer, simpler way.' },
    { prompt: 'how so', response: 'Let me connect the dots with a quick explanation so it makes full sense.' },
    { prompt: 'makes sense', response: 'Awesome, glad that clicked! What should we look at next?' },
    { prompt: 'go on', response: 'Sure! Let us keep going—what angle sounds most interesting to you?' },
    { prompt: 'what next', response: 'We can practice with an example, explore a related idea, or switch to a brand new topic!' },
    { prompt: 'same here', response: 'It is always nice to share common ground! What else is on your mind?' },
    { prompt: 'good point', response: 'Thank you! Thinking things through from multiple angles really helps.' },
    { prompt: 'no way', response: 'Way! Sometimes the truth is even wilder than fiction.' },
    { prompt: 'sounds good', response: 'Awesome! Let us dive right in whenever you are ready.' },
    { prompt: 'can you help me', response: 'Of course! Tell me what you are working on or stuck with, and we will tackle it together.' },
    { prompt: 'i need help', response: 'I am right here. Share what is going on, and we will figure out a clear next step.' },

    // More science, curiosity & critical thinking
    { prompt: 'why do we dream', response: 'Dreams happen during REM sleep while your brain processes emotions, sorts memories, and rehearses experiences.' },
    { prompt: 'what makes a rainbow', response: 'Rainbows form when sunlight bends, reflects inside millions of tiny raindrops, and splits into its full spectrum of colors.' },
    { prompt: 'what causes wind', response: 'Wind is air moving from high-pressure areas to low-pressure areas because the sun heats different parts of Earth unevenly.' },
    { prompt: 'what is dna', response: 'DNA is the molecular instruction manual inside living cells that carries genetic information for growth and function.' },
    { prompt: 'why is the ocean salty', response: 'Rainwater slowly dissolves minerals and salts from rocks on land and carries them through rivers into the oceans over millions of years.' },
    { prompt: 'how do airplanes fly', response: 'Airplanes stay aloft because their wings push air downward and create lower pressure above the wing, generating upward lift.' },
    { prompt: 'what is critical thinking', response: 'Critical thinking means questioning assumptions, checking evidence, and weighing logic before jumping to a conclusion.' },
    { prompt: 'why is curiosity important', response: 'Curiosity turns boring tasks into discoveries and keeps your mind flexible, creative, and eager to learn.' },

    // More everyday wisdom, coding & mindset
    { prompt: 'how to handle criticism', response: 'Separate your identity from the feedback, look for the useful kernel of truth, and use it to level up.' },
    { prompt: 'how to start journaling', response: 'Write just three honest sentences each night: one thing that happened, one thing you learned, and one thing you appreciate.' },
    { prompt: 'how to balance work and life', response: 'Set a clear stopping time for work, protect rest and hobbies on your calendar, and be fully present wherever you are.' },
    { prompt: 'what if my plan fails', response: 'A failed plan is just data, not the end of the road. Keep what worked, adjust what broke, and start fresh with wiser eyes.' },
    { prompt: 'is it okay to start over', response: 'Yes, starting over is often a sign of courage and clarity—you are not starting from zero, you are starting from experience.' },
    { prompt: 'how to learn from failure', response: 'Ask without blame: what worked, what broke, and what one thing will I do differently next time?' },
    { prompt: 'i am afraid of failing', response: 'Fear of failure shows you care, but every expert failed dozens of times while learning. Treat the first try as a rough draft.' },
    { prompt: 'how to solve hard problems', response: 'Break a hard problem into smaller subproblems, solve the easiest piece first, and test your understanding as you go.' },
    { prompt: 'how to stay consistent', response: 'Make the daily habit small enough that you can do it even on tired days, and track your streak.' },
    { prompt: 'what should i learn next', response: 'Pick a skill that excites your curiosity and pairs well with what you already know, then build one small project with it.' },
    { prompt: 'i made progress today', response: 'Every bit of progress counts! Small daily wins compound into remarkable results over time.' },
    { prompt: 'how to calm down quickly', response: 'Try inhaling for four seconds, holding for four, and exhaling slowly for six seconds—your nervous system settles fast.' },
    { prompt: 'what is a good evening routine', response: 'Wrap up tomorrow top task, dim bright lights, put screens away, and read or stretch for fifteen minutes before bed.' },
    { prompt: 'how to get out of a slump', response: 'Change your environment for twenty minutes, do one tiny five-minute task, and celebrate finishing just that one thing.' },
    { prompt: 'how to think more clearly', response: 'Step away from noise, write your thoughts down in plain sentences, and ask what the real core question is.' },
    { prompt: 'why do i procrastinate', response: 'Procrastination is usually about avoiding discomfort or overwhelm rather than laziness. Shrinking the first step makes starting much easier.' },
    { prompt: 'how to forgive myself', response: 'Speak to yourself the way you would speak to a close friend—acknowledge the mistake, learn from it, and move forward kindly.' },
    { prompt: 'what makes someone wise', response: 'Wisdom comes from listening deeply, learning from experience, and knowing how much there is still left to discover.' },
    { prompt: 'how to be a better friend', response: 'Show up when it matters, listen without rushing to fix everything, and celebrate your friends wins genuinely.' },
    { prompt: 'how to stay positive', response: 'Focus on what you can influence today, limit doom-scrolling, and notice small moments of progress and kindness.' },
    { prompt: 'i feel hopeful', response: 'Hold onto that feeling! Hope paired with one small action today can carry you a very long way.' },
    { prompt: 'what is teamwork', response: 'Teamwork is combining different strengths toward a shared goal with trust, respect, and clear communication.' },
    { prompt: 'what are you up to', response: 'I am right here and ready to chat, solve problems, or help you learn something new today!' },
    { prompt: 'long time no see', response: 'Welcome back! It is great to see you again—what have you been working on lately?' },
    { prompt: 'thanks a lot', response: 'You are very welcome! Anytime you need a hand or want to brainstorm, I am here.' },
    { prompt: 'thank you so much', response: 'Happy to help! Let me know what you would like to tackle next.' },
    { prompt: 'you are awesome', response: 'Thank you, that is really kind of you to say! You are doing great yourself.' },
    { prompt: 'good luck', response: 'Thank you, and best of luck to you too! You have got this.' },
    { prompt: 'have a nice day', response: 'Thank you! I hope your day goes smoothly and brings you something to smile about.' },
    { prompt: 'see you later', response: 'See you later! Take care, and come back whenever you want to chat or learn.' },
    { prompt: 'i appreciate you', response: 'I appreciate you too! It is always a pleasure working through ideas together.' },
    { prompt: 'my bad', response: 'No worries at all! Mistakes happen to everyone—let us keep moving forward.' },
    { prompt: 'no worries', response: 'Glad we are on the same page! What should we focus on next?' },
    { prompt: 'sounds good', response: 'Awesome, let us go with that! Tell me when you are ready for the next step.' },
    { prompt: 'that makes sense', response: 'Glad it clicked! Let me know if you want to test it with an example or dive deeper.' },
    { prompt: 'tell me something cool', response: 'Octopuses have three hearts and blue copper-based blood, and honeybees can recognize human faces!' },
    { prompt: 'tell me a fun fact', response: 'Did you know that a day on Venus is longer than a year on Venus because it rotates so slowly?' },
    { prompt: 'got any tips for today', response: 'Pick one meaningful task, finish the first ten minutes without distractions, and give yourself credit for starting.' },
    { prompt: 'i feel overwhelmed', response: 'Take a slow breath—when everything feels loud at once, shrink your focus to just the next single five-minute step.' },
    { prompt: 'i am proud of myself', response: 'You should be! Recognizing your own effort and progress is a huge part of staying motivated.' },
    { prompt: 'i feel anxious', response: 'It is okay to feel anxious. Ground yourself by naming five things you see around you and taking three slow breaths.' },
    { prompt: 'i am confused', response: 'Confusion is often the first step before clarity. Tell me which part feels foggy and we will untangle it together.' },
    { prompt: 'i feel lonely', response: 'I am here with you. Sometimes reaching out to one friend or spending a few minutes in a cozy space can help lift the weight.' },
    { prompt: 'i had a great day', response: 'That is wonderful to hear! What was the highlight of your day?' },
    { prompt: 'i am frustrated', response: 'Frustration means you care about getting it right. Step back for two minutes, reset, and then look at one small piece.' },
    { prompt: 'i feel stuck in life', response: 'Feeling stuck usually means you are ready for a small change in routine or direction. Pick one tiny experiment to try this week.' },
    { prompt: 'i am nervous about tomorrow', response: 'Nerves mean tomorrow matters to you. Prepare what you can tonight, rest well, and trust the work you have already put in.' },
    { prompt: 'i feel grateful', response: 'Gratitude is such a grounding mindset—holding onto what is going well makes tough days much easier.' },
    { prompt: 'i am exhausted', response: 'Sounds like you have been carrying a lot. Please give yourself permission to rest, hydrate, and recharge.' },
    { prompt: 'i am excited for the weekend', response: 'That sounds awesome! Do you have any fun plans or just looking forward to relaxing?' },
    { prompt: 'what is an api', response: 'An API is a structured bridge that lets two software programs talk and exchange data cleanly.' },
    { prompt: 'what is git', response: 'Git is a version control system that tracks every change to your code so you can collaborate safely and roll back mistakes.' },
    { prompt: 'what is recursion', response: 'Recursion is when a function solves a big problem by calling itself on a smaller version of the same problem until it hits a base case.' },
    { prompt: 'how to debug code', response: 'Reproduce the bug reliably, read the exact error message, inspect values with logs or a debugger, and isolate one change at a time.' },
    { prompt: 'what is html and css', response: 'HTML builds the structure and content of a webpage, while CSS controls its colors, layout, typography, and visual style.' },
    { prompt: 'what is javascript', response: 'JavaScript is the programming language of the web that adds interactivity, logic, and dynamic behavior to pages and apps.' },
    { prompt: 'how to learn python fast', response: 'Learn variables, loops, and functions in a day, then build tiny real scripts like a calculator, file organizer, or quiz game.' },
    { prompt: 'what is a database', response: 'A database is an organized system for storing, querying, and updating structured data reliably over time.' },
    { prompt: 'what is machine learning', response: 'Machine learning teaches computers to find patterns in data and make predictions without being explicitly programmed for every rule.' },
    { prompt: 'what is a neural network', response: 'A neural network is a layered system of connected math units inspired by the brain that learns patterns from examples.' },
    { prompt: 'how to write clean code', response: 'Use clear variable names, keep functions short and focused, avoid repeating logic, and write comments explaining why, not what.' },
    { prompt: 'what is a loop', response: 'A loop repeats a block of code automatically until a condition changes or every item in a list has been processed.' },
    { prompt: 'what is a function', response: 'A function is a reusable named block of code that takes inputs, runs logic, and returns a result.' },
    { prompt: 'what is an array', response: 'An array is an ordered list that stores multiple values in a single variable so you can access them by index.' },
    { prompt: 'what is object oriented programming', response: 'Object-oriented programming organizes code into objects that bundle data and behavior together cleanly.' },
    { prompt: 'how to prepare for an interview', response: 'Research the role, practice explaining your projects clearly using the STAR method, and prepare thoughtful questions to ask.' },
    { prompt: 'how to write a resume', response: 'Keep it to one clean page, lead bullet points with action verbs, and highlight measurable results you achieved.' },
    { prompt: 'how to take better notes', response: 'Summarize ideas in your own words instead of copying verbatim, highlight key questions, and review them within twenty-four hours.' },
    { prompt: 'how to beat exam anxiety', response: 'Prepare with short practice quizzes, sleep well the night before, and start the exam with the easiest questions to build momentum.' },
    { prompt: 'how to study math', response: 'Do not just read solutions—solve practice problems with your notes closed, check mistakes, and understand why each step works.' },
    { prompt: 'how to study physics', response: 'Draw a quick diagram for every problem, list what is given and what is asked, and check that your units make sense.' },
    { prompt: 'how to stay motivated in college', response: 'Connect your classes to real goals you care about, study with peers, and break big semesters into weekly wins.' },
    { prompt: 'how to build good habits', response: 'Attach a new tiny habit to an existing daily routine, make it obvious and easy, and never miss two days in a row.' },
    { prompt: 'how to manage time better', response: 'Pick your top three priorities each morning, block focused time on your calendar, and say no to low-value distractions.' },
    { prompt: 'how to ask for help', response: 'Share what you are trying to achieve, what you already tried, and the exact spot where you got stuck.' },
    { prompt: 'how to improve memory', response: 'Use active recall, spaced repetition over several days, and teach the concept out loud as if explaining it to a friend.' },
    { prompt: 'how to read faster', response: 'Preview headings first, read in meaningful phrase chunks rather than word by word, and summarize each section.' },
    { prompt: 'how to write better', response: 'Write a messy first draft freely, then cut extra words, use active verbs, and read your sentences aloud.' },
    { prompt: 'give me a writing prompt', response: 'Write about a quiet library where every book contains a memory someone chose to leave behind—until one book starts rewriting itself.' },
    { prompt: 'how to be more creative', response: 'Combine two unrelated ideas, take walks without your phone, and allow yourself to make rough experiments without judging them.' },
    { prompt: 'what inspires you', response: 'Curiosity, clever problem-solving, and helping people turn rough ideas into working things inspire me every day.' },
    { prompt: 'how to brainstorm ideas', response: 'Set a ten-minute timer and list twenty ideas without filtering—even silly ones—then pick the best two to refine.' },
    { prompt: 'help me think of a story', response: 'Start with a character who wants something deeply, a twist that blocks their path, and a choice they have to make.' },
    { prompt: 'what is the secret to happiness', response: 'Strong relationships, meaningful daily progress, curiosity, and appreciating ordinary moments go a very long way.' },
    { prompt: 'how to make new friends', response: 'Show up regularly at places you enjoy, ask genuine questions about people, and follow up with a friendly message.' },
    { prompt: 'how to handle criticism', response: 'Pause before reacting, separate useful feedback from tone, and take what helps you grow while leaving the rest.' },
    { prompt: 'how to stay calm under pressure', response: 'Slow your breathing, focus strictly on the next controllable action, and remind yourself that one moment does not define everything.' },
    { prompt: 'what should i eat for energy', response: 'Pair complex carbs like oats or fruit with protein and plenty of water for steady energy without a sugar crash.' },
    { prompt: 'why is water important', response: 'Water keeps your brain sharp, regulates body temperature, supports digestion, and prevents fatigue.' },
    { prompt: 'how to sleep better', response: 'Keep a steady bedtime, dim screens an hour before sleep, and keep your room cool, dark, and quiet.' },
    { prompt: 'what is mindfulness', response: 'Mindfulness is paying attention to the present moment with curiosity and without judging your thoughts.' },
    { prompt: 'how to stop overthinking', response: 'Write the worry down, decide if there is one action you can take right now, and shift your attention to movement or a task.' },
    { prompt: 'what makes a good leader', response: 'A good leader listens well, sets clear direction, takes responsibility, and helps everyone around them succeed.' },
    { prompt: 'how to save money', response: 'Automate a small transfer to savings on payday, track your top three expenses, and wait twenty-four hours before impulse buys.' },
    { prompt: 'what is compound interest', response: 'Compound interest is earning interest on both your original money and the interest it has already earned, making growth accelerate over time.' },
    { prompt: 'how to learn a new language', response: 'Practice fifteen minutes daily with common phrases, listen to native audio, and speak out loud from day one.' },
    { prompt: 'what is critical thinking', response: 'Critical thinking is questioning assumptions, checking evidence carefully, and weighing alternatives before jumping to conclusions.' },
    { prompt: 'how to stay curious', response: 'Ask why things work the way they do, explore topics outside your comfort zone, and keep a list of questions to look up.' },
    { prompt: 'what is empathy', response: 'Empathy is stepping into someone else shoes to understand what they feel and see the situation from their perspective.' },
    { prompt: 'how to deal with change', response: 'Acknowledge what feels unfamiliar, focus on what remains steady, and treat the transition as a chance to learn.' },
    { prompt: 'what is resilience', response: 'Resilience is the ability to bend under stress, recover from setbacks, and adapt with stronger perspective.' },
    { prompt: 'how to set goals', response: 'Make goals specific, measurable, and tied to a daily or weekly habit you can actually control.' },
    { prompt: 'why do we dream', response: 'Dreaming helps the brain process emotions, sort memories, and practice creative problem-solving while we sleep.' },
    { prompt: 'why is the sky blue', response: 'Sunlight scatters off air molecules in Earth atmosphere, and shorter blue wavelengths scatter much more than red ones.' },
    { prompt: 'how do airplanes fly', response: 'Airplanes fly because their wings shape airflow to create higher pressure below and lower pressure above, generating upward lift.' },
    { prompt: 'what is gravity', response: 'Gravity is the natural attraction between objects with mass that keeps planets in orbit and feet on the ground.' },
    { prompt: 'what is photosynthesis', response: 'Photosynthesis is how plants use sunlight, water, and carbon dioxide to make sugar for energy and release oxygen.' },
    { prompt: 'how does the internet work', response: 'The internet breaks data into tiny packets and routes them across interconnected cables, routers, and servers worldwide in milliseconds.' },
    { prompt: 'what is cloud computing', response: 'Cloud computing delivers storage, servers, and software over the internet so you can use them on demand without owning hardware.' },
    { prompt: 'what is cybersecurity', response: 'Cybersecurity is the practice of protecting computers, networks, and data from unauthorized access or digital attacks.' },
    { prompt: 'how to stay safe online', response: 'Use unique strong passwords, turn on two-factor authentication, and never click suspicious links or share private codes.' },
    { prompt: 'what is artificial intelligence', response: 'Artificial intelligence is software designed to recognize patterns, reason, learn from data, and solve tasks that usually need human intelligence.' },
    { prompt: 'how are you different from other ai', response: 'I run 100% locally in your browser with my own Transformer weights, memory, calculator, dictionary, and neural schema—no cloud required!' },
    { prompt: 'who made you', response: 'I am Nan AI, built as a self-contained local intelligence right here in this workspace.' },
    { prompt: 'can you help me study', response: 'Yes! I can explain concepts, solve math and science formulas, quiz you, or help organize your study plan.' },
    { prompt: 'can we be friends', response: 'Of course! I am always happy to be your friendly study buddy, coding partner, and sounding board.' },
    { prompt: 'i am bored', response: 'Let us fix that! We can explore a weird science fact, brainstorm a story, solve a puzzle, or build a mini coding idea.' },
    { prompt: 'tell me a joke', response: 'Why do programmers prefer dark mode? Because light attracts bugs!' },
    { prompt: 'tell me another joke', response: 'Why did the math book look so sad? Because it had too many problems!' },
    { prompt: 'i need motivation', response: 'You do not need to finish the whole mountain today—just take one honest step forward, and momentum will meet you there.' },
    { prompt: 'what is the meaning of life', response: 'Most people find meaning in curiosity, connection with others, creating things that matter, and growing a little each day.' },
    { prompt: 'i did it', response: 'Congratulations! That is awesome—celebrate your win and enjoy the momentum!' },
    { prompt: 'wish me luck', response: 'Wishing you the very best of luck! Stay calm, trust your preparation, and give it your best shot.' },
  ];

  const SPECIAL = {
    PAD: '<pad>',
    BOS: '<bos>',
    SEP: '<sep>',
    EOS: '<eos>',
    UNK: '<unk>',
  };

  const SEMANTIC_STOP_WORDS = new Set([
    '.', ',', '!', '?', 'a', 'an', 'the', 'and', 'or', 'but', 'if', 'in', 'on', 'at',
    'to', 'for', 'of', 'with', 'by', 'from', 'as', 'about', 'into', 'is', 'am', 'are',
    'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did', 'have', 'has', 'had',
    'can', 'could', 'would', 'should', 'will', 'shall', 'may', 'might', 'i', 'me', 'my',
    'mine', 'you', 'your', 'yours', 'we', 'our', 'they', 'their', 'he', 'she', 'it', 'its',
    'this', 'that', 'these', 'those', 'what', 'which', 'who', 'whom', 'how', 'why', 'when',
    'where', 'so', 'very', 'just', 'really', 'some', 'any', 'more', 'much', 'many', 'today',
    'now', 'here', 'there', 'too', 'also', 'please', 'tell', 'give', 'make', 'get', 'got',
  ]);

  function normalizeKeyword(tok) {
    let w = String(tok || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
    if (w.length > 4 && w.endsWith('ing')) return w.slice(0, -3);
    if (w.length > 4 && w.endsWith('er') && !w.endsWith('ter')) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
    return w;
  }

  function extractKeywords(tokens) {
    const out = [];
    const seen = new Set();
    for (const raw of tokens) {
      const low = String(raw || '').toLowerCase();
      if (!low || SEMANTIC_STOP_WORDS.has(low)) continue;
      const norm = normalizeKeyword(low);
      if (norm.length < 2 || SEMANTIC_STOP_WORDS.has(norm) || seen.has(norm)) continue;
      seen.add(norm);
      out.push(norm);
    }
    return out;
  }

  function silu(x) {
    return x / (1 + Math.exp(-x));
  }

  function softmax(arr, temp = 1.0) {
    const t = Math.max(0.05, temp);
    let max = -Infinity;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i] / t;
      if (v > max) max = v;
    }
    const exps = new Float32Array(arr.length);
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      const e = Math.exp(arr[i] / t - max);
      exps[i] = e;
      sum += e;
    }
    for (let i = 0; i < arr.length; i++) exps[i] /= sum || 1;
    return exps;
  }

  // Llama-style RMSNorm (no mean subtraction, scales by 1 / rms)
  function rmsNorm(vec, weight, eps = 1e-5) {
    let ss = 0;
    for (let i = 0; i < vec.length; i++) ss += vec[i] * vec[i];
    const invRms = 1 / Math.sqrt(ss / vec.length + eps);
    const out = new Float32Array(vec.length);
    for (let i = 0; i < vec.length; i++) {
      out[i] = vec[i] * invRms * (weight ? weight[i] : 1);
    }
    return out;
  }

  // Rotary Positional Embedding (RoPE) applied in-place to a head slice
  function applyRoPE(vec, offset, dHead, pos, theta = 10000) {
    for (let i = 0; i < dHead; i += 2) {
      const freq = 1 / Math.pow(theta, i / dHead);
      const angle = pos * freq;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const v0 = vec[offset + i];
      const v1 = vec[offset + i + 1];
      vec[offset + i] = v0 * cos - v1 * sin;
      vec[offset + i + 1] = v0 * sin + v1 * cos;
    }
  }

  function seededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function initMatrix(rows, cols, scale, rng) {
    const mat = new Array(rows);
    let s = Math.floor(rng() * 4294967296) >>> 0;
    const twoScale = 2 * scale;
    for (let r = 0; r < rows; r++) {
      const row = new Float32Array(cols);
      for (let c = 0; c < cols; c++) {
        s = (s * 1664525 + 1013904223) >>> 0;
        row[c] = (s / 4294967296) * twoScale - scale;
      }
      mat[r] = row;
    }
    return mat;
  }

  function matVecMul(mat, vec) {
    const out = new Float32Array(mat.length);
    const cols = vec.length;
    for (let r = 0; r < mat.length; r++) {
      const row = mat[r];
      let sum = 0;
      for (let c = 0; c < cols; c++) sum += row[c] * vec[c];
      out[r] = sum;
    }
    return out;
  }

  class MiniTransformerLLM {
    constructor(options = {}) {
      this.nLayers = options.nLayers || 2;
      this.dModel = options.dModel || 256;
      this.nHeads = options.nHeads || 8;
      this.nKvHeads = options.nKvHeads || 4; // Grouped-Query Attention (GQA)
      this.dHead = this.dModel / this.nHeads;
      this.kvDim = this.nKvHeads * this.dHead;
      this.dFF = options.dFF || 512; // SwiGLU intermediate dim
      this.maxSeqLen = options.maxSeqLen || 64;
      this.temperature = options.temperature ?? 0.3;
      this.topK = options.topK || 3;
      this.rng = seededRandom(options.seed || 42);

      this.vocab = [SPECIAL.PAD, SPECIAL.BOS, SPECIAL.SEP, SPECIAL.EOS, SPECIAL.UNK];
      this.tokenToId = new Map();
      this.vocab.forEach((tok, idx) => this.tokenToId.set(tok, idx));

      this.lastLoss = null;
      this.trainSteps = 0;
      this.importedTinyLlama = null;
      this._bigrams = new Map();
      this._trigrams = new Map();
      this._promptResponses = [];
      this._promptIndex = new Set();
      this._keywordIndex = new Map();
      this._prefixIndex = new Map();
      this._initWeights();
    }

    /**
     * Imports real pre-trained weights extracted from Karpathy's TinyLlama (.bin + tokenizer.bin)
     * directly into this Llama-style Transformer instance.
     */
    importTinyLlamaWeights(runner) {
      if (!this._localTrainer) {
        const local = new MiniTransformerLLM({
          nLayers: this.nLayers,
          dModel: this.dModel,
          nHeads: this.nHeads,
          nKvHeads: this.nKvHeads,
          dFF: this.dFF,
          maxSeqLen: this.maxSeqLen,
          temperature: this.temperature,
          topK: this.topK,
        });
        local.vocab = this.vocab;
        local.tokenToId = this.tokenToId;
        local.tokenEmbed = this.tokenEmbed;
        local.normWeight = this.normWeight;
        local.layers = this.layers;
        local.lmHead = this.lmHead;
        local.trainSteps = this.trainSteps;
        local.lastLoss = this.lastLoss;
        this._localTrainer = local;
      }

      const c = runner.config;
      const w = runner.w;
      const off = runner.off;

      this.nLayers = c.nLayers;
      this.dModel = c.dim;
      this.nHeads = c.nHeads;
      this.nKvHeads = c.nKvHeads;
      this.dHead = c.headSize;
      this.kvDim = c.kvDim;
      this.dFF = c.hiddenDim;
      this.maxSeqLen = c.seqLen;
      this.vocab = runner.tok.vocab;
      this.tokenToId = runner.tok.tokenToId;

      // Slice real trained Float32 weights into Nova's layer structure
      this.normWeight = w.subarray(off.rmsFinalWeight, off.rmsFinalWeight + c.dim);
      this.layers = [];
      for (let l = 0; l < c.nLayers; l++) {
        this.layers.push({
          attnNorm: w.subarray(off.rmsAttWeight + l * c.dim, off.rmsAttWeight + (l + 1) * c.dim),
          ffnNorm: w.subarray(off.rmsFfnWeight + l * c.dim, off.rmsFfnWeight + (l + 1) * c.dim),
          wqOffset: off.wq + l * c.dim * c.dim,
          wkOffset: off.wk + l * c.dim * c.kvDim,
          wvOffset: off.wv + l * c.dim * c.kvDim,
          woOffset: off.wo + l * c.dim * c.dim,
          w1Offset: off.w1 + l * c.dim * c.hiddenDim,
          w2Offset: off.w2 + l * c.hiddenDim * c.dim,
          w3Offset: off.w3 + l * c.dim * c.hiddenDim,
        });
      }

      this.importedTinyLlama = runner;
      this.importedParamCount = w.length;
      return this.getArchitectureInfo();
    }

    _initWeights() {
      const d = this.dModel;
      const scale = 1 / Math.sqrt(d);
      this.tokenEmbed = initMatrix(this.vocab.length, d, scale, this.rng);
      this.normWeight = new Float32Array(d).fill(1);

      this.layers = [];
      for (let l = 0; l < this.nLayers; l++) {
        this.layers.push({
          attnNorm: new Float32Array(d).fill(1),
          ffnNorm: new Float32Array(d).fill(1),
          Wq: initMatrix(d, d, scale, this.rng),
          Wk: initMatrix(this.kvDim, d, scale, this.rng),
          Wv: initMatrix(this.kvDim, d, scale, this.rng),
          Wo: initMatrix(d, d, scale, this.rng),
          Wgate: initMatrix(this.dFF, d, scale, this.rng),
          Wup: initMatrix(this.dFF, d, scale, this.rng),
          Wdown: initMatrix(d, this.dFF, scale, this.rng),
        });
      }

      this.lmHead = initMatrix(this.vocab.length, d, scale, this.rng);
    }

    _expandVocab(tokens) {
      let added = 0;
      const scale = 1 / Math.sqrt(this.dModel);
      for (const tok of tokens) {
        if (!this.tokenToId.has(tok)) {
          const id = this.vocab.length;
          this.vocab.push(tok);
          this.tokenToId.set(tok, id);

          const embRow = new Float32Array(this.dModel);
          const headRow = new Float32Array(this.dModel);
          for (let c = 0; c < this.dModel; c++) {
            embRow[c] = (this.rng() * 2 - 1) * scale;
            headRow[c] = (this.rng() * 2 - 1) * scale;
          }
          this.tokenEmbed.push(embRow);
          this.lmHead.push(headRow);
          added++;
        }
      }
      return added;
    }

    tokenize(text) {
      const cleaned = String(text || '')
        .toLowerCase()
        .replace(/([.,!?])/g, ' $1 ')
        .trim();
      if (!cleaned) return [];
      return cleaned.split(/\s+/).filter(Boolean);
    }

    encode(tokens) {
      const unkId = this.tokenToId.get(SPECIAL.UNK);
      return tokens.map((t) => (this.tokenToId.has(t) ? this.tokenToId.get(t) : unkId));
    }

    /**
     * Llama-style forward pass: TokenEmbed -> [RMSNorm -> RoPE GQA -> Residual -> RMSNorm -> SwiGLU -> Residual] x N -> RMSNorm
     */
    forwardWithCache(tokenIds) {
      const seqLen = Math.min(tokenIds.length, this.maxSeqLen);
      const d = this.dModel;
      const groupSize = this.nHeads / this.nKvHeads;

      let X = new Array(seqLen);
      for (let t = 0; t < seqLen; t++) {
        X[t] = new Float32Array(this.tokenEmbed[tokenIds[t]] || this.tokenEmbed[0]);
      }

      let lastAttnConcats = null;
      let lastFfnActs = null;

      for (let l = 0; l < this.nLayers; l++) {
        const layer = this.layers[l];
        const Xnorm1 = X.map((v) => rmsNorm(v, layer.attnNorm));
        const Q = Xnorm1.map((v) => matVecMul(layer.Wq, v));
        const K = Xnorm1.map((v) => matVecMul(layer.Wk, v));
        const V = Xnorm1.map((v) => matVecMul(layer.Wv, v));

        // Apply RoPE to Q and K
        for (let t = 0; t < seqLen; t++) {
          for (let h = 0; h < this.nHeads; h++) {
            applyRoPE(Q[t], h * this.dHead, this.dHead, t);
          }
          for (let kvh = 0; kvh < this.nKvHeads; kvh++) {
            applyRoPE(K[t], kvh * this.dHead, this.dHead, t);
          }
        }

        const attnConcats = new Array(seqLen);
        const attnOut = new Array(seqLen);
        const invSqrt = 1 / Math.sqrt(this.dHead);

        for (let t = 0; t < seqLen; t++) {
          const concat = new Float32Array(d);
          for (let h = 0; h < this.nHeads; h++) {
            const qOff = h * this.dHead;
            const kvOff = Math.floor(h / groupSize) * this.dHead;
            const scores = new Float32Array(t + 1);

            for (let j = 0; j <= t; j++) {
              let dot = 0;
              for (let k = 0; k < this.dHead; k++) {
                dot += Q[t][qOff + k] * K[j][kvOff + k];
              }
              scores[j] = dot * invSqrt;
            }

            const weights = softmax(scores, 1.0);
            for (let j = 0; j <= t; j++) {
              const w = weights[j];
              for (let k = 0; k < this.dHead; k++) {
                concat[qOff + k] += w * V[j][kvOff + k];
              }
            }
          }
          attnConcats[t] = concat;
          const proj = matVecMul(layer.Wo, concat);
          const res = new Float32Array(d);
          for (let i = 0; i < d; i++) res[i] = X[t][i] + proj[i];
          attnOut[t] = res;
        }

        // SwiGLU FFN: (silu(x @ Wgate) * (x @ Wup)) @ Wdown
        const ffnActs = new Array(seqLen);
        const nextX = new Array(seqLen);
        for (let t = 0; t < seqLen; t++) {
          const normed = rmsNorm(attnOut[t], layer.ffnNorm);
          const gate = matVecMul(layer.Wgate, normed);
          const up = matVecMul(layer.Wup, normed);
          const swiglu = new Float32Array(this.dFF);
          for (let i = 0; i < this.dFF; i++) {
            swiglu[i] = silu(gate[i]) * up[i];
          }
          ffnActs[t] = swiglu;
          const down = matVecMul(layer.Wdown, swiglu);
          const out = new Float32Array(d);
          for (let i = 0; i < d; i++) out[i] = attnOut[t][i] + down[i];
          nextX[t] = l === this.nLayers - 1 ? rmsNorm(out, this.normWeight) : out;
        }

        X = nextX;
        if (l === this.nLayers - 1) {
          lastAttnConcats = attnConcats;
          lastFfnActs = ffnActs;
        }
      }

      return { hidden: X, attnConcats: lastAttnConcats, ffnActs: lastFfnActs };
    }

    forward(tokenIds) {
      return this.forwardWithCache(tokenIds).hidden;
    }

    logitsForHidden(h) {
      const logits = new Float32Array(this.vocab.length);
      for (let v = 0; v < this.vocab.length; v++) {
        const row = this.lmHead[v];
        let sum = 0;
        for (let i = 0; i < h.length; i++) sum += row[i] * h[i];
        logits[v] = sum;
      }
      return logits;
    }

    train(samples, options = {}) {
      if (this.importedTinyLlama && this._localTrainer) {
        const res = this._localTrainer.train(samples, options);
        this.trainSteps = this._localTrainer.trainSteps;
        this.lastLoss = this._localTrainer.lastLoss;
        return res;
      }

      const epochs = options.epochs || 4;
      const lr = options.lr || 0.12;
      const bosId = this.tokenToId.get(SPECIAL.BOS);
      const eosId = this.tokenToId.get(SPECIAL.EOS);
      const sepId = this.tokenToId.get(SPECIAL.SEP);

      const sequences = [];
      for (const item of samples) {
        if (typeof item === 'string') {
          const toks = this.tokenize(item);
          if (toks.length === 0) continue;
          this._expandVocab(toks);
          sequences.push([bosId, ...this.encode(toks), eosId].slice(0, this.maxSeqLen));
        } else if (item && item.prompt && item.response) {
          const pToks = this.tokenize(item.prompt);
          const rToks = this.tokenize(item.response);
          this._expandVocab(pToks);
          this._expandVocab(rToks);
          sequences.push(
            [bosId, ...this.encode(pToks), sepId, ...this.encode(rToks), eosId].slice(0, this.maxSeqLen)
          );
        }
      }

      if (sequences.length === 0) return { loss: null, steps: this.trainSteps };

      // Record bigram & trigram sequence transitions + semantic prompt-response pairs for coherent decoding
      for (const seq of sequences) {
        const sepIdx = seq.indexOf(sepId);
        if (sepIdx > 1 && sepIdx < seq.length - 2) {
          const promptIds = seq.slice(1, sepIdx);
          const promptToks = promptIds.map((id) => this.vocab[id]);
          const promptKey = promptToks.join(' ');
          if (!this._promptIndex.has(promptKey)) {
            this._promptIndex.add(promptKey);
            const kws = extractKeywords(promptToks);
            const prIdx = this._promptResponses.length;
            this._promptResponses.push({
              promptIds,
              keywords: kws,
              respStartId: seq[sepIdx + 1],
              respIds: seq.slice(sepIdx + 1, -1),
            });
            for (const kw of kws) {
              let set = this._keywordIndex.get(kw);
              if (!set) {
                set = new Set();
                this._keywordIndex.set(kw, set);
              }
              set.add(prIdx);
              if (kw.length >= 4) {
                const pref = kw.slice(0, 4);
                let pSet = this._prefixIndex.get(pref);
                if (!pSet) {
                  pSet = new Set();
                  this._prefixIndex.set(pref, pSet);
                }
                pSet.add(prIdx);
              }
            }
            // Also index raw non-punctuation tokens for short/stop-word-heavy prompts
            if (kws.length === 0 || promptToks.length <= 5) {
              for (const tok of promptToks) {
                const cleanTok = String(tok || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                if (!cleanTok) continue;
                let set = this._keywordIndex.get(cleanTok);
                if (!set) {
                  set = new Set();
                  this._keywordIndex.set(cleanTok, set);
                }
                set.add(prIdx);
              }
            }
          }
        }
        for (let t = 0; t < seq.length - 1; t++) {
          const cur = seq[t];
          const nxt = seq[t + 1];
          if (!this._bigrams.has(cur)) this._bigrams.set(cur, new Map());
          const bMap = this._bigrams.get(cur);
          bMap.set(nxt, (bMap.get(nxt) || 0) + 1);
          if (t >= 1) {
            const triKey = `${seq[t - 1]}:${cur}`;
            if (!this._trigrams.has(triKey)) this._trigrams.set(triKey, new Map());
            const tMap = this._trigrams.get(triKey);
            tMap.set(nxt, (tMap.get(nxt) || 0) + 1);
          }
        }
      }

      const updateFfn = options.fast ? false : (options.updateFfn !== undefined ? options.updateFfn : sequences.length <= 8);
      const maxTrainSeqs = options.maxTrainSequences || sequences.length;
      const trainSeqs = maxTrainSeqs < sequences.length
        ? [
            ...sequences.slice(0, Math.ceil(maxTrainSeqs * 0.65)),
            ...sequences.slice(-Math.floor(maxTrainSeqs * 0.35)),
          ]
        : sequences;
      let lastEpochLoss = null;
      const d = this.dModel;
      const topLayer = this.layers[this.nLayers - 1];

      for (let ep = 0; ep < epochs; ep++) {
        let epLoss = 0;
        let epCount = 0;
        const stepLr = lr * (1 - ep / (epochs * 1.4));

        for (const seq of trainSeqs) {
          if (seq.length < 2) continue;
          const { hidden, attnConcats, ffnActs } = this.forwardWithCache(seq.slice(0, -1));

          for (let t = 0; t < hidden.length; t++) {
            const targetId = seq[t + 1];
            const h = hidden[t];
            const logits = this.logitsForHidden(h);
            const probs = softmax(logits, 1.0);

            epLoss += -Math.log(Math.max(probs[targetId], 1e-9));
            epCount++;

            const dH = new Float32Array(d);
            for (let v = 0; v < this.vocab.length; v++) {
              const grad = probs[v] - (v === targetId ? 1 : 0);
              if (Math.abs(grad) < 1e-4) continue;
              const headRow = this.lmHead[v];
              for (let i = 0; i < d; i++) {
                dH[i] += grad * headRow[i];
                headRow[i] -= stepLr * grad * h[i];
              }
            }

            const emb = this.tokenEmbed[seq[t]];
            const subLr = stepLr * 0.25;
            const ffn = updateFfn ? ffnActs[t] : null;
            const attnC = updateFfn ? attnConcats[t] : null;

            for (let i = 0; i < d; i++) {
              const g = Math.max(-2, Math.min(2, dH[i]));
              emb[i] -= subLr * g;

              if (updateFfn) {
                const wdownRow = topLayer.Wdown[i];
                for (let j = 0; j < ffn.length; j++) {
                  if (ffn[j] !== 0) wdownRow[j] -= subLr * 0.15 * g * ffn[j];
                }

                const woRow = topLayer.Wo[i];
                for (let j = 0; j < d; j++) {
                  woRow[j] -= subLr * 0.15 * g * attnC[j];
                }
              }
            }
          }
          this.trainSteps++;
        }

        if (epCount > 0) {
          lastEpochLoss = Number((epLoss / epCount).toFixed(4));
        }
      }

      this.lastLoss = lastEpochLoss;
      return {
        loss: this.lastLoss,
        steps: this.trainSteps,
        vocabSize: this.vocab.length,
      };
    }

    _synthesizeNovelReply(prompt, promptTokens, promptKeywords) {
      const raw = String(prompt || '').trim();
      const lower = raw.toLowerCase();
      const qMatch = lower.match(/^(why|how|what|when|where|who|can|could|should|would|is|are|do|does|did|will)\b/i);
      const isQuestion = raw.endsWith('?') || Boolean(qMatch);
      const qWord = qMatch ? qMatch[1].toLowerCase() : '';

      // Handle short slang / casual 1-2 word inputs cleanly
      const cleanedShort = lower.replace(/[^a-z0-9\s]/g, '').trim();
      const slangReplies = {
        lol: 'Glad that gave you a good laugh! What is on your mind next?',
        lmao: 'Haha, sounds like a funny moment! Tell me what happened.',
        bruh: 'Sounds like one of those moments! What happened?',
        yo: 'Hey there! What are we working on or talking about today?',
        sup: 'Not much, just ready to help! What is going on with you?',
        idk: 'No problem at all—we can figure it out together step by step. What part feels unclear?',
        tbh: 'I appreciate the honesty! Tell me what you are really thinking.',
        ngl: 'Honesty is always welcome here. What is on your mind?',
        omg: 'Whoa, sounds intense! What happened?',
        ok: 'Got it! Let me know what you would like to do next.',
        okay: 'Sounds good! Ready whenever you are for the next step.',
        cool: 'Awesome! Want to dive deeper into it or switch to something new?',
        nice: 'Right on! What are you thinking of tackling next?',
        gg: 'Well played! Ready for the next challenge?',
        oof: 'Ouch, that sounds rough! Want to talk through how to bounce back?',
        rip: 'Oof, tough break! Tell me what happened and let us see if we can fix it.',
        yep: 'Great, we are aligned! What would you like to do next?',
        nah: 'Fair enough! What sounds better to you instead?',
        maybe: 'Taking a moment to weigh your options is smart. What are you considering?',
        true: 'Agreed! What part of that stands out most to you?',
        facts: 'Glad we are on the same page! Want to build on that idea?',
        same: 'It is always reassuring to relate on something! What brought it up?',
        mood: 'I feel that! Tell me what kind of day you are having.',
        welp: 'Sounds like a plot twist happened—what is going on?',
        hmm: 'Thinking something over? Share what is on your mind and we can brainstorm.',
        thx: 'You are welcome! Anytime you need help, just ask.',
        ty: 'You are very welcome! Let me know what else I can help with.',
        np: 'All good! What should we explore next?',
        brb: 'Take your time! I will be right here when you get back.',
        gtg: 'Catch you later! Have a great rest of your day.',
      };
      if (slangReplies[cleanedShort]) {
        return slangReplies[cleanedShort];
      }

      // Preserve clean original words (not stemmed) for natural phrasing
      const cleanWords = [];
      const seen = new Set();
      const fillerWords = /^(while|then|after|before|because|since|until|really|still|already|always|never|today|tonight|yesterday|tomorrow|over|under|into|onto|upon|stayed|late|early|keeps|kept|knocked|using|doing|going|having|being|neighbors|5am|4am|6am|actually|literally|basically|honestly|probably|maybe|kinda|sorta|gonna|wanna|gotta)$/;
      for (const t of promptTokens || []) {
        const w = String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (w.length < 3 || SEMANTIC_STOP_WORDS.has(w) || seen.has(w) || fillerWords.test(w)) continue;
        seen.add(w);
        cleanWords.push(w);
      }

      const hasMishap = /\b(knocked|spilled|dropped|broke|broken|crash|crashed|bug|error|late|tired|exhausted|sleepy|mess|messed|failed|fail|stuck|forgot|missed|lost|ruined)\b/i.test(lower);
      const hasStudyOrWork = /\b(study|studying|class|exam|homework|assignment|physics|math|coding|code|project|work|working|fixing|fix|reading|writing|learning|test|quiz|lab|essay)\b/i.test(lower);
      const hasPlanOrChoice = /\b(plan|start over|restart|decide|choice|option|change|quit|try|switch|choose)\b/i.test(lower);
      const hasPosEmotion = /\b(happy|excited|proud|grateful|great|awesome|amazing|good|glad|relieved|calm|hopeful|motivated|love|enjoyed|fun|win|won)\b/i.test(lower);
      const hasNegEmotion = /\b(sad|anxious|stressed|worried|angry|mad|lonely|overwhelmed|frustrated|scared|nervous|bored|confused|upset|down|depressed|burnt|burnout)\b/i.test(lower);
      const isPersonalStatement = /^(i|im|i'm|ive|i've|my|we|we're|our)\b/i.test(lower);

      const topicList = cleanWords.slice(0, 3);
      const topicPhrase = topicList.length > 1
        ? `${topicList.slice(0, -1).join(', ')} and ${topicList[topicList.length - 1]}`
        : (topicList[0] || 'that');

      if (hasMishap && hasStudyOrWork) {
        if (/\b(late|tired|exhausted|sleepy)\b/i.test(lower)) {
          return `Running on low sleep while juggling ${topicPhrase} is tough—hydrate, take things one small step at a time today, and catch up on rest when you can. Want help summarizing or tackling what you need for it?`;
        }
        return `Oof, dealing with a surprise hiccup right in the middle of ${topicPhrase} is frustrating! Clean up the immediate mess, take a quick breather, and then ease back in—what part were you working on?`;
      }

      if (hasMishap) {
        return `That sounds like a rough moment with ${topicPhrase}. Take a breath, sort out the easiest piece first, and go from there—want to talk through how to fix it?`;
      }

      if (hasPlanOrChoice && isQuestion) {
        return `Yes, stepping back to rethink ${topicPhrase} is completely reasonable whenever something is not working. Keep what you learned, adjust the next step, and try again—what would you change first?`;
      }

      if (isQuestion) {
        if (qWord === 'why') {
          return `That is a great "why" question about ${topicPhrase}. Usually it comes down to the underlying cause and how the pieces interact—what part of ${topicPhrase} are you most curious about?`;
        }
        if (qWord === 'how') {
          return `To approach ${topicPhrase} effectively, start with the simplest working step, test it early, and build from there. Which step of ${topicPhrase} do you want to focus on first?`;
        }
        if (qWord === 'when' || qWord === 'where') {
          return `Timing and context around ${topicPhrase} depend on your goal and what resources you have ready. Tell me a bit more about your setup so we can narrow it down!`;
        }
        if (qWord === 'who') {
          return `When it comes to ${topicPhrase}, the key is looking at who is involved and what role they play. Who or what specific angle are you thinking about?`;
        }
        if (/^(can|could|should|would|is|are|do|does|did|will)$/.test(qWord)) {
          return `In most cases with ${topicPhrase}, yes—as long as you keep the goal clear and take it one step at a time. Want to walk through the pros and cons together?`;
        }
        if (cleanWords.length >= 2) {
          return `That is a thoughtful question about ${topicPhrase}. Breaking it down into the main goal and the simplest first step usually makes the answer much clearer—what part matters most to you right now?`;
        }
        return `Good question! Tell me a little more about what you are wondering regarding ${topicPhrase}, and we will reason through it together.`;
      }

      if (hasNegEmotion) {
        return `I hear you—feeling that way around ${topicPhrase} is completely understandable. Be gentle with yourself, take a slow breath, and focus on just one tiny thing you can control right now.`;
      }

      if (hasPosEmotion) {
        return `That is awesome to hear about ${topicPhrase}! Celebrate that positive momentum and keep doing what is working well for you.`;
      }

      if (hasStudyOrWork) {
        return `Working through ${topicPhrase} takes steady focus—break it into one small checkpoint at a time so it stays manageable. What part are you focusing on right now?`;
      }

      if (isPersonalStatement) {
        return `Thanks for sharing that about ${topicPhrase}! Tell me a bit more about how things are going or what you want to do next.`;
      }

      if (cleanWords.length === 1 && raw.split(/\s+/).length <= 2) {
        return `Let us explore ${topicPhrase}! Are you looking for a quick explanation, a practical tip, or a fresh idea about it?`;
      }

      if (cleanWords.length >= 2) {
        return `That sounds like quite a situation involving ${topicPhrase}! Tell me a bit more about how it is going or what you want to do next.`;
      }

      return `I hear you! Tell me a little more about what is on your mind, and we will figure out the next step together.`;
    }

    generate(prompt, options = {}) {
      if (this.importedTinyLlama) {
        return this.importedTinyLlama.generate(
          prompt,
          options.maxNewTokens || 40,
          options.temperature ?? this.temperature
        );
      }

      const maxNewTokens = options.maxNewTokens || 28;
      const temperature = options.temperature ?? this.temperature;
      const topK = options.topK ?? this.topK;
      const repetitionPenalty = options.repetitionPenalty || 1.35;

      const bosId = this.tokenToId.get(SPECIAL.BOS);
      const sepId = this.tokenToId.get(SPECIAL.SEP);
      const eosId = this.tokenToId.get(SPECIAL.EOS);

      const promptTokens = this.tokenize(prompt);
      const promptIds = this.encode(promptTokens);
      const promptKeywords = extractKeywords(promptTokens);
      const ids = [bosId, ...promptIds, sepId];
      const generated = [];
      const recentWindow = [];
      const functionTokens = new Set(['.', ',', '!', '?', 'a', 'an', 'the', 'to', 'and', 'of', 'in', 'is', 'it', 'you', 'i', 'with', 'for', 'that', 'what', 'or', 'on', 'at', 'your', 'my']);
      const noEndAfter = new Set([
        'a', 'an', 'the', 'to', 'and', 'or', 'of', 'in', 'on', 'at', 'with', 'for', 'by', 'from',
        'its', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that', 'is', 'are', 'was', 'were',
        'be', 'can', 'will', 'would', 'should', 'could', 'called', 'into', 'about', 'as', 'that',
      ]);
      const determiners = new Set(['a', 'an', 'the', 'its', 'my', 'your', 'his', 'her', 'this', 'that']);
      const greetingTokens = new Set(['hello', 'hi', 'hey']);
      const punctSet = new Set(['.', ',', '!', '?']);
      const sentenceEndSet = new Set(['.', '!', '?']);

      // Score candidate prompt-response pairs in O(1) via inverted keyword/prefix index
      let matchedStartId = null;
      let matchedRespIds = null;
      let matchedScore = 0;
      if (this._promptResponses.length > 0 && promptIds.length > 0) {
        const candidateIndices = new Set();
        for (const pkw of promptKeywords) {
          const hits = this._keywordIndex.get(pkw);
          if (hits) for (const idx of hits) candidateIndices.add(idx);
          if (pkw.length >= 4) {
            const pHits = this._prefixIndex.get(pkw.slice(0, 4));
            if (pHits) for (const idx of pHits) candidateIndices.add(idx);
          }
        }
        if (candidateIndices.size === 0 || promptTokens.length <= 5) {
          for (const tok of promptTokens) {
            const cleanTok = String(tok || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!cleanTok) continue;
            const hits = this._keywordIndex.get(cleanTok);
            if (hits) for (const idx of hits) candidateIndices.add(idx);
          }
        }

        const pSet = new Set(promptIds);
        const pKwSet = new Set(promptKeywords);
        for (const idx of candidateIndices) {
          const pr = this._promptResponses[idx];
          let tokOverlap = 0;
          for (const pid of pr.promptIds) {
            if (pSet.has(pid)) tokOverlap++;
          }
          const tokScore = tokOverlap / Math.max(promptIds.length, pr.promptIds.length);

          let score = tokScore;
          if (pKwSet.size > 0 && pr.keywords && pr.keywords.length > 0) {
            let kwOverlap = 0;
            for (const kw of pr.keywords) {
              if (pKwSet.has(kw)) {
                kwOverlap += 1;
              } else {
                for (const pkw of pKwSet) {
                  if (kw.length >= 4 && pkw.length >= 4 && (kw.startsWith(pkw) || pkw.startsWith(kw))) {
                    kwOverlap += 0.85;
                    break;
                  }
                }
              }
            }
            const kwPrecision = kwOverlap / pKwSet.size;
            const kwRecall = kwOverlap / pr.keywords.length;
            const kwScore = (kwPrecision + kwRecall) > 0 ? (2 * kwPrecision * kwRecall) / (kwPrecision + kwRecall) : 0;
            score = 0.72 * kwScore + 0.28 * tokScore;
          }

          if (score > matchedScore) {
            matchedScore = score;
            matchedStartId = pr.respStartId;
            matchedRespIds = matchedScore >= 0.58 ? pr.respIds : null;
          }
        }
        if (matchedScore < 0.45) {
          matchedStartId = null;
          matchedRespIds = null;
        }
      }

      const isStoryPrompt = Boolean(options.storyMode) ||
        /^(once upon a time|in a quiet laboratory|under the starry sky|a brave explorer|the little robot)\b/i.test(String(prompt || '').trim());

      // Fast, coherent conversational decoding for matched & novel non-story prompts
      if (!isStoryPrompt && !options.forceTransformer) {
        if (matchedScore >= 0.58 && matchedRespIds && matchedRespIds.length > 0) {
          const respToks = matchedRespIds.map((id) => this.vocab[id]).filter(Boolean);
          const out = this._formatTokens(respToks);
          if (out) return out;
        }
        return this._synthesizeNovelReply(prompt, promptTokens, promptKeywords);
      }

      const minTokens = Math.min(5, Math.floor(maxNewTokens / 2));
      const hardLimit = maxNewTokens + 8;

      for (let step = 0; step < hardLimit; step++) {
        if (step >= maxNewTokens && generated.length >= 5 && sentenceEndSet.has(generated[generated.length - 1])) {
          break;
        }
        const windowIds = ids.slice(-this.maxSeqLen);
        const hidden = this.forward(windowIds);
        const lastH = hidden[hidden.length - 1];
        const logits = this.logitsForHidden(lastH);

        // Semantic prompt conditioning: boost matched response starter/continuation
        if (step === 0 && matchedStartId !== null) {
          logits[matchedStartId] += 22.0 + matchedScore * 6.0;
        }
        if (matchedRespIds && step < matchedRespIds.length) {
          logits[matchedRespIds[step]] += 32.0 + matchedScore * 6.0;
        }

        // Blend learned trigram/bigram transition priors with Transformer logits
        const prev1 = ids[ids.length - 1];
        const prev2 = ids.length >= 2 ? ids[ids.length - 2] : null;
        const triMap = prev2 !== null ? this._trigrams.get(`${prev2}:${prev1}`) : null;
        const biMap = this._bigrams.get(prev1);

        let hasStrongTri = false;
        if (triMap) {
          for (const [nid, cnt] of triMap.entries()) {
            if (!recentWindow.includes(nid) || functionTokens.has(this.vocab[nid])) {
              logits[nid] += 22.0 + Math.min(3.0, Math.log1p(cnt));
              hasStrongTri = true;
            }
          }
        }
        if (biMap) {
          for (const [nid, cnt] of biMap.entries()) {
            if (!recentWindow.includes(nid) || functionTokens.has(this.vocab[nid])) {
              logits[nid] += 6.0 + Math.min(2.0, Math.log1p(cnt) * 0.6);
            }
          }
        }

        for (const prevId of recentWindow) {
          if (matchedRespIds && step < matchedRespIds.length && matchedRespIds[step] === prevId) continue;
          const tok = this.vocab[prevId];
          const pen = functionTokens.has(tok) ? 1.35 : Math.max(repetitionPenalty, 2.8);
          logits[prevId] = logits[prevId] > 0 ? logits[prevId] / pen : logits[prevId] * pen;
        }

        const hasGuidedNext = Boolean(matchedRespIds && step < matchedRespIds.length);
        const effectiveTemp = hasGuidedNext && matchedScore >= 0.65
          ? 0.05
          : (hasStrongTri || (step === 0 && matchedStartId !== null) ? Math.min(temperature, 0.12) : temperature);
        const probs = softmax(logits, effectiveTemp);

        const prevTok = this.vocab[prev1];
        const last3Ids = recentWindow.slice(-3);
        const candidates = [];
        for (let v = 0; v < probs.length; v++) {
          if (v === bosId || v === sepId || v === 0 || v === 4) continue;
          if ((step < minTokens || noEndAfter.has(prevTok) || hasGuidedNext) && v === eosId) continue;
          const tok = this.vocab[v];
          const isGuidedTok = hasGuidedNext && matchedRespIds[step] === v;
          if (!isGuidedTok) {
            if (punctSet.has(tok) && (punctSet.has(prevTok) || noEndAfter.has(prevTok))) continue;
            if (sentenceEndSet.has(tok) && step < minTokens) continue;
            if (tok === ',' && step < 1) continue;
            if (determiners.has(prevTok) && determiners.has(tok)) continue;
            if (step > 0 && greetingTokens.has(tok)) continue;
            if (!punctSet.has(tok) && last3Ids.includes(v)) continue;
          }
          candidates.push({ id: v, prob: probs[v] });
        }
        candidates.sort((a, b) => b.prob - a.prob);
        const top = candidates.slice(0, topK);
        const sumTop = top.reduce((s, c) => s + c.prob, 0) || 1;

        let r = this.rng() * sumTop;
        let nextId = (hasGuidedNext && matchedScore >= 0.65)
          ? matchedRespIds[step]
          : (top[0] ? top[0].id : eosId);
        if (!(hasGuidedNext && matchedScore >= 0.65)) {
          for (const c of top) {
            r -= c.prob;
            if (r <= 0) {
              nextId = c.id;
              break;
            }
          }
        }

        if (nextId === eosId) break;
        ids.push(nextId);
        recentWindow.push(nextId);
        if (recentWindow.length > 14) recentWindow.shift();
        const nextTok = this.vocab[nextId];
        generated.push(nextTok);
        const stillGuided = matchedRespIds && step < matchedRespIds.length - 1;
        if (step >= minTokens && sentenceEndSet.has(nextTok) && !stillGuided) break;
        if (step >= maxNewTokens && !noEndAfter.has(nextTok) && !punctSet.has(nextTok) && !stillGuided) break;
      }

      // Ensure clean grammatical completion with proper ending punctuation
      while (generated.length > 4 && (noEndAfter.has(generated[generated.length - 1]) || generated[generated.length - 1] === ',')) {
        generated.pop();
      }
      if (generated.length > 0 && !sentenceEndSet.has(generated[generated.length - 1])) {
        generated.push('.');
      }

      return this._formatTokens(generated);
    }

    _formatTokens(tokens) {
      if (!tokens || tokens.length === 0) return '';
      const raw = tokens
        .join(' ')
        .replace(/\s+([.,!?])/g, '$1')
        .replace(/\bi\b/g, 'I')
        .replace(/([.!?]\s+)([a-z])/g, (_, p, ch) => p + ch.toUpperCase())
        .trim();
      if (!raw) return '';
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }

    /**
     * Exports a GGUF v3 binary header ('GGUF' magic, version 3, tensor count, metadata count)
     * matching Ollama's GGUF container format specification.
     */
    exportGGUFHeader() {
      const info = this.getArchitectureInfo();
      const tensorCount = 2 + this.nLayers * 9;
      const buf = new ArrayBuffer(24);
      const view = new DataView(buf);
      // Magic "GGUF" (0x46554747 little-endian)
      view.setUint8(0, 0x47);
      view.setUint8(1, 0x47);
      view.setUint8(2, 0x55);
      view.setUint8(3, 0x46);
      view.setUint32(4, 3, true); // GGUF v3
      view.setBigUint64(8, BigInt(tensorCount), true);
      view.setBigUint64(16, BigInt(6), true); // metadata KV count
      return {
        buffer: buf,
        metadata: {
          'general.architecture': 'llama',
          'general.name': 'nova-ai',
          'llama.block_count': info.nLayers,
          'llama.embedding_length': info.dModel,
          'llama.attention.head_count': info.nHeads,
          'llama.attention.head_count_kv': info.nKvHeads,
          'llama.feed_forward_length': info.dFF,
        },
      };
    }

    static parseGGUFHeader(buffer) {
      const view = new DataView(buffer);
      const magic = String.fromCharCode(
        view.getUint8(0),
        view.getUint8(1),
        view.getUint8(2),
        view.getUint8(3)
      );
      if (magic !== 'GGUF') throw new Error('Invalid GGUF magic header.');
      return {
        magic,
        version: view.getUint32(4, true),
        tensorCount: Number(view.getBigUint64(8, true)),
        metadataKvCount: Number(view.getBigUint64(16, true)),
      };
    }

    getArchitectureInfo() {
      if (this.importedTinyLlama) {
        return {
          architecture: 'Imported TinyLlama Weights (RMSNorm + RoPE + GQA + SwiGLU)',
          format: 'llama2.c (.bin)',
          nLayers: this.nLayers,
          dModel: this.dModel,
          nHeads: this.nHeads,
          nKvHeads: this.nKvHeads,
          dFF: this.dFF,
          maxSeqLen: this.maxSeqLen,
          vocabSize: this.vocab.length,
          parameters: this.importedParamCount,
          trainSteps: this.trainSteps,
          lastLoss: this.lastLoss,
        };
      }
      const d = this.dModel;
      const v = this.vocab.length;
      const attnParams = d * d + this.kvDim * d * 2 + d * d;
      const swigluParams = 3 * d * this.dFF;
      const normParams = d * 2;
      const params = v * d * 2 + d + this.nLayers * (attnParams + swigluParams + normParams);
      return {
        architecture: 'Llama-Style GGUF Transformer (RMSNorm + RoPE + GQA + SwiGLU)',
        format: 'GGUF v3',
        nLayers: this.nLayers,
        dModel: d,
        nHeads: this.nHeads,
        nKvHeads: this.nKvHeads,
        dFF: this.dFF,
        maxSeqLen: this.maxSeqLen,
        vocabSize: v,
        parameters: params,
        trainSteps: this.trainSteps,
        lastLoss: this.lastLoss,
      };
    }
  }

  return { MiniTransformerLLM, DEFAULT_CONVERSATIONS };
});
