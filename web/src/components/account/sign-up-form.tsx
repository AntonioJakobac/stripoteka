'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { FormField } from '@/components/form-field';
import { useSignUpForm } from '@/hooks/forms/use-sign-up-form';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { signInPath } from '@/lib/sign-in-path';
import { AccountForm } from './account-form';
import { PasswordField } from './password-field';

export function SignUpForm({ back }: { back: string }) {
  const t = useTranslations('Account');
  const common = useTranslations('Common');
  const { textOf } = useErrorTexts();
  const { formProps, field, formError, canSend } = useSignUpForm(back);
  const shelfName = field('shelfName');
  const email = field('email');
  const password = field('password');

  return (
    <AccountForm
      formProps={formProps}
      error={textOf(formError, 'signUp')}
      button={common('signUp')}
      canSend={canSend}
    >
      <FormField
        {...shelfName}
        error={textOf(shelfName.error)}
        label={t('shelfName')}
        autoComplete="nickname"
        placeholder={t('shelfNamePlaceholder')}
        hint={t('shelfNameHint')}
      />
      <FormField
        {...email}
        error={
          email.error && (
            <>
              {textOf(email.error)}
              {email.error === 'EMAIL_TAKEN' && (
                <>
                  {' '}
                  <Link href={signInPath(back)} replace>
                    {common('signIn')}
                  </Link>
                </>
              )}
            </>
          )
        }
        label={t('email')}
        type="email"
        autoComplete="email"
        placeholder="ime@primer.rs"
      />
      <PasswordField
        {...password}
        error={textOf(password.error)}
        autoComplete="new-password"
        hint={t('passwordHint')}
      />
    </AccountForm>
  );
}
