import { signUpSchema } from '@stripoteka/schemas';
import { useSignUp } from '@/hooks/queries/use-account';
import { useForm } from './use-form';

export function useSignUpForm(back: string) {
  const { mutateAsync: signUp } = useSignUp();
  return useForm({
    schema: signUpSchema,
    lateFields: ['email'],
    send: async (form) => {
      await signUp(form);
      // A new load, so the header and the page show the signed-in visitor.
      window.location.replace(back);
    },
  });
}
