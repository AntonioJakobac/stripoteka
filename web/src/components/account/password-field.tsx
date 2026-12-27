'use client';

import { useTranslations } from 'next-intl';
import { type ComponentProps, useState } from 'react';
import { FormField } from '@/components/form-field';

type Props = Omit<
  ComponentProps<typeof FormField>,
  'label' | 'type' | 'button' | 'placeholder'
>;

export function PasswordField(props: Props) {
  const t = useTranslations('Account');
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      {...props}
      label={t('password')}
      type={visible ? 'text' : 'password'}
      autoCapitalize="none"
      button={
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={t(visible ? 'hidePassword' : 'showPassword')}
          className="absolute top-1 right-1 grid size-11 cursor-pointer place-items-center rounded-full"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-6"
          >
            <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z" />
            <circle cx="12" cy="12" r="3.2" />
            {visible && <path d="M3 3l18 18" />}
          </svg>
        </button>
      }
    />
  );
}
