import path from 'path';

const AUTH_DIR = path.join(__dirname, '../../playwright/.auth');

export const AUTH_FILES = {
  user1: path.join(AUTH_DIR, 'user1.json'),
  user2: path.join(AUTH_DIR, 'user2.json'),
};
