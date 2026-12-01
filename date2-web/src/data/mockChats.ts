export interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
}

export interface ChatThread {
  id: string;
  name: string;
  online: boolean;
  unreadCount: number;
  lastTime: string;
  messages: ChatMessage[];
}

export const MOCK_CHATS: ChatThread[] = [
  {
    id: 'c1',
    name: 'Jordan Park',
    online: true,
    unreadCount: 2,
    lastTime: '2m ago',
    messages: [
      {
        id: 'm1',
        sender: 'them',
        text: 'Hey Maya! Saw you like pour-over coffee too — any favorite spot in Seattle?',
        time: '5:30 PM',
      },
      {
        id: 'm2',
        sender: 'me',
        text: 'Hi Jordan! I love Milstead in Fremont. Have you been?',
        time: '5:34 PM',
      },
      {
        id: 'm3',
        sender: 'them',
        text: 'Yes! Their cortado is unbeatable. Want to grab one this Saturday?',
        time: '5:36 PM',
      },
    ],
  },
  {
    id: 'c2',
    name: 'Elena Vance',
    online: false,
    unreadCount: 0,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm4',
        sender: 'me',
        text: 'Okay, I have to guess: is the chocolate part the lie?',
        time: 'Yesterday',
      },
      {
        id: 'm5',
        sender: 'them',
        text: 'Haha, caught me! Nobody actually hates chocolate.',
        time: 'Yesterday',
      },
    ],
  },
  {
    id: 'c3',
    name: 'Samir Patel',
    online: true,
    unreadCount: 1,
    lastTime: '1h ago',
    messages: [
      {
        id: 'm6',
        sender: 'them',
        text: 'Just finished a 5k by Green Lake — how is your week going?',
        time: '4:15 PM',
      },
    ],
  },
];
