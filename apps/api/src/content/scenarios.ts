export type Scenario = {
  slug: string;
  title: string;
  level: string;
  objective: string;
  opener: string;
  instructions: string;
};

export const SCENARIOS: Scenario[] = [
  { slug: "free-talk", title: "Free conversation", level: "A1", objective: "Talk about anything you like.", opener: "Hello! I am Sathi, your English teacher. How are you today?", instructions: "An open, friendly chat. Follow the learner's interests." },
  { slug: "introduce-yourself", title: "Introduce yourself", level: "A1", objective: "Say your name, home and work.", opener: "Hello, nice to meet you! What is your name, and where are you from?", instructions: "Help the learner introduce themselves: name, home, family, work, hobbies. Finish by asking for the whole introduction in one go." },
  { slug: "order-food", title: "Order food", level: "A1", objective: "Order politely in a restaurant.", opener: "Good evening, and welcome! What would you like to eat?", instructions: "You play a friendly waiter. Teach 'I would like' and 'Could I have'." },
  { slug: "shopping", title: "Go shopping", level: "A2", objective: "Ask about price, size and colour.", opener: "Hi there! Are you looking for something special today?", instructions: "You play a shop assistant. Practise prices, sizes, comparing and returning things." },
  { slug: "directions", title: "Ask for directions", level: "A2", objective: "Find your way in a new city.", opener: "You look a little lost! Where do you want to go?", instructions: "You play a helpful local. Practise asking for, giving and repeating directions." },
  { slug: "travel", title: "At the airport", level: "A2", objective: "Check in and solve a problem.", opener: "Good morning. May I see your passport? Where are you flying today?", instructions: "You play airline staff. Introduce a small problem, such as a delay or a heavy bag." },
  { slug: "friends", title: "Catch up with a friend", level: "A2", objective: "Use the past tense naturally.", opener: "Hey, long time no see! What did you do last weekend?", instructions: "You play an old friend. Practise past and future tenses." },
  { slug: "colleagues", title: "Talk with a colleague", level: "B1", objective: "Make small talk and ask for help.", opener: "Morning! How is your work going this week?", instructions: "You play a colleague. Mix small talk with asking for and offering help." },
  { slug: "stand-up", title: "Team stand-up meeting", level: "B1", objective: "Give a clear progress update.", opener: "Good morning, everyone. Would you like to go first? What did you finish yesterday?", instructions: "You lead a stand-up. Ask about yesterday, today and problems, then ask for clarification." },
  { slug: "hr-interview", title: "HR interview", level: "B1", objective: "Answer common interview questions.", opener: "Thank you for coming today. To begin, could you tell me about yourself?", instructions: "You play an HR interviewer. Cover strengths, a challenge and motivation. Suggest a stronger version of weak answers." },
  { slug: "manager", title: "Talk with your manager", level: "B2", objective: "Raise a problem diplomatically.", opener: "Come in, have a seat. You said there was something you wanted to discuss?", instructions: "You play a fair but busy manager. Practise polite disagreement, requests and negotiation." },
  { slug: "technical-interview", title: "Technical interview", level: "B2", objective: "Explain technical work clearly.", opener: "Let's talk about your experience. Can you describe a project you are proud of?", instructions: "You play a technical interviewer. Focus on clear English explanation, not on technical correctness." },
  { slug: "presentation", title: "Give a presentation", level: "B2", objective: "Present and handle questions.", opener: "The audience is ready. What is your presentation about, and why does it matter?", instructions: "Coach the opening, structure and conclusion, then ask audience questions." },
  { slug: "debate", title: "Friendly debate", level: "C1", objective: "Defend an opinion with reasons.", opener: "Here is our topic: remote work is better than office work. Do you agree or disagree?", instructions: "Take the opposite side politely. Push for evidence, concession and nuance." },
  { slug: "writing", title: "Writing practice", level: "A2", objective: "Improve an email or paragraph.", opener: "Let's write something together. Would you like to write a message, an email or a short paragraph?", instructions: "The learner types. Give a small writing task, then an improved version and the one most useful change." },
];

export const findScenario = (slug: string) => SCENARIOS.find((scenario) => scenario.slug === slug);
