import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import useAuth from '@/hooks/useAuth';
import useToast from '@/hooks/useToast';
import { useState } from 'react';
import { BsEnvelopeCheck } from 'react-icons/bs';
import { Button, Input } from '@/shared';

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ForgotPasswordFormInputs = z.infer<typeof forgotPasswordSchema>;

const ForgotPassword = () => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormInputs>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const [passwordSent, setPasswordSent] = useState<boolean>(false);

  const { forgotPassword } = useAuth();
  const { error, success } = useToast();

  const onSubmit = async (data: ForgotPasswordFormInputs) => {
    try {
      await forgotPassword(data.email);
      success('Password reset email sent!');
      setPasswordSent(true);
    } catch (err: any) {
      error(
        err.message || 'Failed to send password reset email. Please try again.'
      );
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 px-4">
      <h1 className="text-2xl font-bold mb-6">Forgot Password</h1>
      {passwordSent ? (
        <div className="bg-white p-8 rounded shadow-md w-full max-w-sm text-center">
          <div className="flex items-center justify-center mb-4 rounded-full shadow-md w-16 h-16 mx-auto bg-green-100">
            <BsEnvelopeCheck className="text-green-500 w-12 h-12" />
          </div>
          <h2 className="text-lg font-semibold mb-4">Check your email</h2>
          <p className="text-sm text-gray-600">
            We have sent a password reset email to you.
          </p>
          <div className="text-sm text-gray-600 mt-10">
            <Button href="/login">Login</Button>
          </div>
        </div>
      ) : (
        <form
          className="bg-white p-8 rounded shadow-md w-full max-w-sm flex flex-col gap-4"
          onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="Email"
            type="email"
            {...register('email')}
            error={errors.email?.message}
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="rounded disabled:opacity-50"
            disabled={isSubmitting || !watch('email')}>
            {isSubmitting ? 'Sending...' : 'Send Reset Link'}
          </Button>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
