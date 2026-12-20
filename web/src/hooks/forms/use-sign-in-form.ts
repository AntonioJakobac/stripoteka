import { signInSchema } from '@stripoteka/schemas';
import { useSignIn } from '@/hooks/queries/use-account';
import { useForm } from './use-form';

export function useSignInForm(back: string) {
  const { mutateAsync: signIn } = useSignIn();
  return useForm({
    schema: signInSchema,
    lateFields: ['email'],
    send: async (form) => {
      await signIn(form);
      // A new load, so the header and the page show the signed-in visitor.
      window.location.replace(back);
    },
  });
}
