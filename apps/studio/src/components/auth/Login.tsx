import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { Button, Input } from '@/shared';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().nonempty('Password is required'),
});

type LoginFormInputs = z.infer<typeof loginSchema>;

const Login = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
  });

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard/studio';

  const {
    signIn,
    state: { error: err },
  } = useAuth();
  const { error, success } = useToast();

  const onSubmit = async (data: LoginFormInputs) => {
    await signIn(data.email, data.password);
    if (err) {
      if (err.includes('not confirmed')) {
        error('Email not confirmed. A new confirmation email has been sent.');
        return;
      }
      error('Login failed. Please check your credentials.');
      return;
    }
    success('Login successful!');

    const safeRedirect = redirect?.startsWith('/') ? redirect : '/dashboard';
    navigate(safeRedirect);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 px-4">
      <h1 className="text-2xl font-bold mb-6">Welcome Back!</h1>
      <form
        className="bg-white p-8 rounded shadow-md w-full max-w-sm flex flex-col gap-4"
        onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Email"
          type="email"
          {...register('email')}
          error={errors.email?.message}
        />
        <Input
          label="Password"
          type="password"
          {...register('password')}
          error={errors.password?.message}
        />
        <div className="text-right text-sm">
          <Link to="/forgot-password" className="text-blue-600 hover:underline">
            Forgot Password?
          </Link>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="rounded disabled:opacity-50"
          disabled={isSubmitting}>
          {isSubmitting ? 'Logging in...' : 'Login'}
        </Button>
        <div className="text-center text-sm mt-2">
          Don't have an account?{' '}
          <Link to="/signup" className="text-blue-600 hover:underline">
            Sign up
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Login;
