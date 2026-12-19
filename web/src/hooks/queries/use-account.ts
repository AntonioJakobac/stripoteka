import { useMutation } from '@tanstack/react-query';
import { accountApi } from '@/services/http/account';

export const useSignUp = () =>
  useMutation({ mutationFn: accountApi.signUp.bind(accountApi) });

export const useSignIn = () =>
  useMutation({ mutationFn: accountApi.signIn.bind(accountApi) });

export const useSignOut = () =>
  useMutation({
    mutationFn: () => accountApi.signOut(),
    // A new load, so nothing on the page still belongs to the old account.
    onSuccess: () => window.location.reload(),
  });
