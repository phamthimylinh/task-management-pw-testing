import path from 'path';

const AUTH_DIR = path.join(__dirname, '../../playwright/.auth');

export const AUTH_FILES = {
  user: path.join(AUTH_DIR, 'user.json'),
  admin: path.join(AUTH_DIR, 'admin.json'),
};
