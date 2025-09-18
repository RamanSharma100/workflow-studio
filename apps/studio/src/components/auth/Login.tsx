import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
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
    dispatch,
  } = useAuth();
  const { error, success } = useToast();

  const onSubmit = async (data: LoginFormInputs) => {
    await signIn(data.email, data.password);
    if (err) {
      error('Login failed. Please check your credentials.');
      return;
    }
    dispatch({ type: 'SET_ERROR', payload: null });
    success('Login successful!');

    const safeRedirect = redirect?.startsWith('/') ? redirect : '/dashboard';
    navigate(safeRedirect);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 px-4">
      <h1 className="text-2xl font-bold mb-6">Welcome to Login Page</h1>
      <form
        className="bg-white p-8 rounded shadow-md w-full max-w-sm flex flex-col gap-4"
        onSubmit={handleSubmit(onSubmit)}
        noValidate>
        <label className="flex flex-col">
          <span className="mb-1 text-sm font-medium">Email</span>
          <input
            type="email"
            className={`border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
              errors.email
                ? 'border-red-500 focus:ring-red-400'
                : 'focus:ring-blue-400'
            }`}
            placeholder="you@example.com"
            {...register('email')}
            autoComplete="email"
          />
          {errors.email && (
            <span className="text-xs text-red-500 mt-1">
              {errors.email.message}
            </span>
          )}
        </label>
        <label className="flex flex-col">
          <span className="mb-1 text-sm font-medium">Password</span>
          <input
            type="password"
            className={`border rounded px-3 py-2 focus:outline-none focus:ring-2 ${
              errors.password
                ? 'border-red-500 focus:ring-red-400'
                : 'focus:ring-blue-400'
            }`}
            placeholder="••••••••"
            {...register('password')}
            autoComplete="current-password"
          />
          {errors.password && (
            <span className="text-xs text-red-500 mt-1">
              {errors.password.message}
            </span>
          )}
        </label>
        <button
          type="submit"
          className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
          disabled={isSubmitting}>
          {isSubmitting ? 'Logging in...' : 'Login'}
        </button>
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
