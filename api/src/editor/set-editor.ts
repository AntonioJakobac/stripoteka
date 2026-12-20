import { signInSchema } from '@stripoteka/schemas';
import { UsersRepository } from '../auth/users.repository.js';

const USAGE = 'Usage: npm run editor -- add <email>, or remove <email>';

/** Gives or takes away the editor role. Returns what to print. */
export async function setEditor(users: UsersRepository, args: string[]) {
  const [action, typedEmail] = args;
  const email = signInSchema.shape.email.safeParse(typedEmail).data;
  if (args.length !== 2 || !email || !['add', 'remove'].includes(action)) {
    throw new Error(USAGE);
  }

  const isEditor = action === 'add';
  const user = await users.setEditor(email, isEditor);
  if (!user) {
    throw new Error(`There is no account with the email ${email}.`);
  }
  return `${user.shelfName} (${email}) is ${isEditor ? 'now' : 'no longer'} an editor.`;
}
