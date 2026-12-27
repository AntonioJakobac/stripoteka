'use client';

import { useTranslations } from 'next-intl';
import { FormField } from '@/components/form-field';
import { useSignInForm } from '@/hooks/forms/use-sign-in-form';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { AccountForm } from './account-form';
import { PasswordField } from './password-field';

export function SignInForm({ back }: { back: string }) {
  const t = useTranslations('Account');
  const common = useTranslations('Common');
  const { textOf } = useErrorTexts();
  const { formProps, field, formError, canSend } = useSignInForm(back);
  const email = field('email');
  const password = field('password');

  return (
    <AccountForm
      formProps={formProps}
      error={textOf(formError)}
      button={common('signIn')}
      canSend={canSend}
    >
      <FormField
        {...email}
        error={textOf(email.error)}
        label={t('email')}
        type="email"
        autoComplete="email"
        placeholder="ime@primer.rs"
      />
      <PasswordField
        {...password}
        error={textOf(password.error)}
        autoComplete="current-password"
      />
    </AccountForm>
  );
}
