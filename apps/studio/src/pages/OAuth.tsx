import clsx from 'clsx';
import axios from 'axios';
import { useState } from 'react';
import { useEffect } from 'react';
import {
  FaSpinner,
  FaCheckCircle as FaCircleCheck,
  FaUserShield,
  FaArrowRight,
} from 'react-icons/fa';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import useDocumentTitle from '../hooks/useDocumentTitle';

interface RunnerConfirmResponse {
  message: string;
  runner_id: string;
}

const OAuthPage = () => {
  useDocumentTitle('Agent OAuth Authorization', 'Authorize and register local runner execution agents.');
  const { isAuthenticated, isLoading, session } = useAuth();
  const [searchParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<RunnerConfirmResponse | null>(null);
  const { success: successMessage, error } = useToast();

  const runnerId = searchParams.get('runner_id');
  const tempRunnerId = searchParams.get('runner_temp_id');
  const navigate = useNavigate();

  const handleRunnerAuth = async () => {
    if (!runnerId && !tempRunnerId) return;
    setLoading(true);
    try {
      const payload = runnerId
        ? { runner_id: runnerId }
        : { runner_temp_id: tempRunnerId };

      const response = await axios.post<RunnerConfirmResponse>(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/runner/confirm`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token}`,
          },
        },
      );

      if (response.status === 200) {
        setSuccess(response.data);
        successMessage("Runner authorized successfully!");
      }
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Failed to authenticate runner';
      error(message);
      console.error('Error during runner authentication:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
      const target = `${pathname}${search}`;
      navigate(`/login?redirect=${encodeURIComponent(target)}`, {
        replace: true,
      });
    }
  }, [isAuthenticated, isLoading, navigate, pathname, search]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#050505] p-6 relative overflow-hidden">
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary-600/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse delay-700" />

      <div className="glass-card max-w-md w-full p-10 rounded-4xl relative z-10 border-white/5 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-16 h-16 bg-primary-500/10 rounded-2xl flex items-center justify-center mb-6 ring-1 ring-primary-500/20">
            <FaUserShield className="text-3xl text-primary-500" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight mb-2">
            Verify Runner Connection
          </h1>
          <p className="text-gray-400 font-medium">
            Securely link the device runner that will orchestrate agents
          </p>
        </div>

        {success ? (
          <div className="animate-in fade-in zoom-in duration-500">
            <div className="flex flex-col items-center p-8 bg-green-500/5 border border-green-500/20 rounded-3xl text-center">
              <FaCircleCheck className="text-5xl text-green-500 mb-6 drop-shadow-[0_0_15px_rgba(34,197,94,0.4)]" />
              <h3 className="text-xl font-bold text-white mb-2">
                {success.message}
              </h3>
              <p className="text-gray-400 text-sm mb-6 truncate w-full">
                Linked with{' '}
                <span className="text-primary-400 font-mono">
                  {success.runner_id}
                </span>
              </p>

              <div className="w-full h-px bg-white/5 mb-8" />

              <p className="text-gray-500 text-xs mb-6">
                Your runner has been authorized and is ready to host agents.
              </p>

              <Link
                to="/dashboard/studio"
                className="w-full flex items-center justify-center gap-2 py-4 bg-white text-black font-black uppercase text-[11px] tracking-[0.2em] rounded-xl hover:bg-gray-200 transition-all shadow-lg shadow-white/5 active:scale-95">
                Go to Dashboard <FaArrowRight />
              </Link>
            </div>
          </div>
        ) : runnerId || tempRunnerId ? (
          <div className="space-y-8">
            <div className="p-6 bg-white/5 rounded-2xl border border-white/5 space-y-2 text-center">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                Target Runner ID
              </span>
              <p className="text-primary-400 font-mono font-bold text-lg truncate tracking-tighter">
                {runnerId || tempRunnerId}
              </p>
            </div>

            <button
              onClick={handleRunnerAuth}
              disabled={loading}
              aria-busy={loading}
              className={clsx(
                'w-full flex items-center justify-center gap-3 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-[11px] transition-all duration-300 shadow-xl active:scale-[0.98]',
                loading
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-white/5'
                  : 'bg-primary-600 hover:bg-primary-500 text-white shadow-primary-600/20 border-t border-white/20',
              )}>
              {loading ? (
                <FaSpinner
                  className="animate-spin text-lg"
                  aria-hidden="true"
                />
              ) : (
                <>
                  Authorize Runner <FaArrowRight />
                </>
              )}
            </button>

            <p className="text-center text-[10px] text-gray-600 uppercase font-bold tracking-widest">
              Authenticated via <span className="text-gray-400">Studio</span>
            </p>
          </div>
        ) : (
          <div
            className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-center"
            role="alert">
            <p className="text-red-400 font-bold text-sm">
              No runner credentials found in request.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OAuthPage;
