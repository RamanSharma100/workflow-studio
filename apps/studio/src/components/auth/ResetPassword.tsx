import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import useAuth from '@/hooks/useAuth';
import useToast from '@/hooks/useToast';
import { useState } from 'react';
import { MdLockReset } from 'react-icons/md';
import { Button, Input } from '@/shared';
import { PASSWORD_REGEX } from '@/lib/constants';
import { useLocation, useSearchParams } from 'react-router-dom';
import AuthShell from './AuthShell';

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        PASSWORD_REGEX,
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      ),
    confirmPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        PASSWORD_REGEX,
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetPasswordFormInputs = z.infer<typeof resetPasswordSchema>;

const ResetPassword = () => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormInputs>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const [passwordResetSuccess, setPasswordResetSuccess] =
    useState<boolean>(false);

  const { resetPassword } = useAuth();
  const { error, success } = useToast();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('token') || undefined;
  const { hash } = useLocation();
  const hashParam = hash.substring(1);
  const params = new URLSearchParams(hashParam);
  const errorHash = decodeURIComponent(params.get('error') || '');
  const errorDescriptionHash = decodeURIComponent(
    params.get('error_description') || ''
  );

  const onSubmit = async (data: ResetPasswordFormInputs) => {
    try {
      await resetPassword(data.password, resetToken);
      success('Password reset successfully!');
      setPasswordResetSuccess(true);
    } catch (err: any) {
      error(err.message || 'Failed to reset password. Please try again.');
    }
  };

  if (errorHash) {
    return (
      <AuthShell centered>
        <div>
          <div className="flex items-center justify-center mb-4 rounded-full shadow-md w-16 h-16 mx-auto bg-red-100 dark:bg-red-950/50">
            <MdLockReset className="text-red-500 w-12 h-12" />
          </div>
          <h2 className="text-lg font-semibold mb-4 text-text">Error</h2>
          <p className="text-sm text-text-muted">
            {errorDescriptionHash || 'An error occurred. Please try again.'}
          </p>
          <div className="text-sm text-text-muted mt-10">
            <Button href="/forgot-password">Forgot Password?</Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset Password" centered={passwordResetSuccess}>
      {passwordResetSuccess ? (
        <div>
          <div className="flex items-center justify-center mb-4 rounded-full shadow-md w-16 h-16 mx-auto bg-green-100 dark:bg-green-950/50">
            <MdLockReset className="text-green-500 w-12 h-12" />
          </div>
          <h2 className="text-lg font-semibold mb-4 text-text">
            Password Reset Successful
          </h2>
          <p className="text-sm text-text-muted">
            Your password has been reset successfully. You can now log in with
            your new password.
          </p>
          <div className="text-sm text-text-muted mt-10">
            <Button href="/login">Login</Button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="New Password"
            type="password"
            {...register('password')}
            error={errors.password?.message}
          />
          <Input
            label="Confirm New Password"
            type="password"
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="rounded disabled:opacity-50"
            disabled={
              isSubmitting || !watch('password') || !watch('confirmPassword')
            }>
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPassword;
