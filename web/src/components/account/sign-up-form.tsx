'use client';

import Link from 'next/link';
import { FormField } from '@/components/form-field';
import { useSignUpForm } from '@/hooks/forms/use-sign-up-form';
import { errorTexts } from '@/lib/error-texts';
import { signInPath } from '@/lib/sign-in-path';
import { AccountForm } from './account-form';
import { PasswordField } from './password-field';

const texts: typeof errorTexts = {
  ...errorTexts,
  TOO_MANY_ATTEMPTS: 'Previše pokušaja. Probaj ponovo za sat vremena.',
};

export function SignUpForm({ back }: { back: string }) {
  const { formProps, field, formError, canSend } = useSignUpForm(back);
  const shelfName = field('shelfName');
  const email = field('email');
  const password = field('password');

  return (
    <AccountForm
      formProps={formProps}
      error={formError && texts[formError]}
      button="Napravi nalog"
      canSend={canSend}
    >
      <FormField
        {...shelfName}
        error={shelfName.error && texts[shelfName.error]}
        label="Ime na polici"
        autoComplete="nickname"
        placeholder="Na primer: Jelena"
        hint="Vide ga drugi čitaoci; od njega je adresa tvoje police."
      />
      <FormField
        {...email}
        error={
          email.error && (
            <>
              {texts[email.error]}
              {email.error === 'EMAIL_TAKEN' && (
                <>
                  {' '}
                  <Link href={signInPath(back)} replace>
                    Prijavi se
                  </Link>
                </>
              )}
            </>
          )
        }
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="ime@primer.rs"
      />
      <PasswordField
        {...password}
        error={password.error && texts[password.error]}
        autoComplete="new-password"
        hint="Najmanje 8 znakova."
      />
    </AccountForm>
  );
}
