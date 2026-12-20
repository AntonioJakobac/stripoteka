'use client';

import { FormField } from '@/components/form-field';
import { useSignInForm } from '@/hooks/forms/use-sign-in-form';
import { errorTexts } from '@/lib/error-texts';
import { AccountForm } from './account-form';
import { PasswordField } from './password-field';

export function SignInForm({ back }: { back: string }) {
  const { formProps, field, formError, canSend } = useSignInForm(back);
  const email = field('email');
  const password = field('password');

  return (
    <AccountForm
      formProps={formProps}
      error={formError && errorTexts[formError]}
      button="Prijavi se"
      canSend={canSend}
    >
      <FormField
        {...email}
        error={email.error && errorTexts[email.error]}
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="ime@primer.rs"
      />
      <PasswordField
        {...password}
        error={password.error && errorTexts[password.error]}
        autoComplete="current-password"
      />
    </AccountForm>
  );
}
