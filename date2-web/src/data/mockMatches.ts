export interface MatchProfile {
  id: string;
  name: string;
  age: number;
  city: string;
  distanceMiles: number;
  compatibility: number;
  bio: string;
  promptQuestion: string;
  promptAnswer: string;
  interests: string[];
  verified: boolean;
  online: boolean;
  category: 'top' | 'new';
}

export const MOCK_MATCHES: MatchProfile[] = [
  {
    id: 'm1',
    name: 'Jordan Park',
    age: 28,
    city: 'Seattle',
    distanceMiles: 3,
    compatibility: 94,
    bio: 'Architect who spends Saturday mornings sketching at neighborhood cafes.',
    promptQuestion: 'My ideal Sunday',
    promptAnswer: 'Farmers market pastries, a long walk by the water, and cooking pasta.',
    interests: ['Coffee', 'Art Galleries', 'Photography'],
    verified: true,
    online: true,
    category: 'top',
  },
  {
    id: 'm2',
    name: 'Elena Vance',
    age: 26,
    city: 'Bellevue',
    distanceMiles: 7,
    compatibility: 91,
    bio: 'Product designer, indie concert regular, and competitive board gamer.',
    promptQuestion: 'Two truths and a lie',
    promptAnswer: 'I have climbed Mt. Rainier, speak 3 languages, and hate chocolate.',
    interests: ['Live Music', 'Board Games', 'Hiking'],
    verified: true,
    online: false,
    category: 'top',
  },
  {
    id: 'm3',
    name: 'Samir Patel',
    age: 29,
    city: 'Seattle',
    distanceMiles: 2,
    compatibility: 88,
    bio: 'Bookstore browser, amateur ramen chef, and weekend trail runner.',
    promptQuestion: 'Best way to break the ice',
    promptAnswer: 'Send me your favorite underrated coffee spot in town.',
    interests: ['Cooking', 'Reading', 'Coffee'],
    verified: false,
    online: true,
    category: 'new',
  },
  {
    id: 'm4',
    name: 'Chloe Bennett',
    age: 27,
    city: 'Tacoma',
    distanceMiles: 14,
    compatibility: 86,
    bio: 'Ceramicist and yoga instructor looking for thoughtful conversation.',
    promptQuestion: 'What I value most',
    promptAnswer: 'Curiosity, kindness, and laughing over small things.',
    interests: ['Yoga', 'Art Galleries', 'Travel'],
    verified: true,
    online: false,
    category: 'new',
  },
];
