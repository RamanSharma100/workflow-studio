import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';

const signupSchema = z
  .object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupForm = z.infer<typeof signupSchema>;

const Signup = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const {
    signUp,
    state: { error: err },
    dispatch,
  } = useAuth();

  const navigate = useNavigate();
  const { error, success } = useToast();

  const onSubmit = async (data: SignupForm) => {
    await signUp(data.email, data.password);
    if (err) {
      error('Signup failed. Please try again.');
      return;
    }
    dispatch({ type: 'SET_ERROR', payload: null });
    success('Signup successful! Please verify your email.');
    navigate('/login');
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 px-4">
      <h1 className="text-2xl font-bold mb-6">Create an Account</h1>
      <form
        className="bg-white p-8 rounded shadow-md w-full max-w-sm flex flex-col gap-4"
        onSubmit={handleSubmit(onSubmit)}
        noValidate>
        <label className="flex flex-col">
          <span className="mb-1 text-sm font-medium">Email</span>
          <input
            type="email"
            {...register('email')}
            className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
            placeholder="you@example.com"
          />
          {errors.email && (
            <span className="text-red-500 text-xs mt-1">
              {errors.email.message}
            </span>
          )}
        </label>
        <label className="flex flex-col">
          <span className="mb-1 text-sm font-medium">Password</span>
          <input
            type="password"
            {...register('password')}
            className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
            placeholder="••••••••"
          />
          {errors.password && (
            <span className="text-red-500 text-xs mt-1">
              {errors.password.message}
            </span>
          )}
        </label>
        <label className="flex flex-col">
          <span className="mb-1 text-sm font-medium">Confirm Password</span>
          <input
            type="password"
            {...register('confirmPassword')}
            className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
            placeholder="••••••••"
          />
          {errors.confirmPassword && (
            <span className="text-red-500 text-xs mt-1">
              {errors.confirmPassword.message}
            </span>
          )}
        </label>
        <button
          type="submit"
          className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">
          Sign Up
        </button>
        <div className="text-center text-sm mt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:underline">
            Login
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Signup;
