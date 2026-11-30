export interface MockAccountPreview {
  username: string;
  email: string;
  displayName: string;
}

export const MOCK_ACCOUNT_PREVIEW: MockAccountPreview = {
  username: 'maya.lin',
  email: 'maya@date2.example',
  displayName: 'Maya Lin',
};

export const TAKEN_USERNAMES: string[] = ['admin', 'date2', 'maya.lin', 'support'];
