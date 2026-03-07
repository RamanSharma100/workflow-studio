import clsx from 'clsx';
import axios from 'axios';
import { useState } from 'react';
import { FaSpinner } from 'react-icons/fa6';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';

const OAuthPage = () => {
  const { isAuthenticated, isLoading, session } = useAuth();
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const [loading, setLoading] = useState<boolean>(false);
  const [success, setSuccess] = useState<{
    message: string;
    agent_id: string;
    status: 'success';
  }>();
  const { success: successMessage, error } = useToast();

  const agentId = searchParams.get('agent_id');
  const tempAgentId = searchParams.get('agent_temp_id');

  const navigate = useNavigate();

  const handleAgentAuth = async () => {
    if (!agentId && !tempAgentId) {
      console.error('No agent ID provided');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/agent/confirm`,
        { agent_id: agentId || '', temp_id: tempAgentId || '' },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token}`,
          },
        },
      );

      if (response.status === 200) {
        setSuccess({
          message: response.data.message,
          agent_id: response.data.agent_id,
          status: 'success',
        });
        successMessage(response.data.message);
      }
    } catch (err) {
      error('Failed to authenticate agent');
      setSuccess(undefined);
      console.error('Error during agent authentication:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated && !isLoading) {
    navigate(`/login?redirect=${pathname}`, { replace: true });
  }

  if (!isAuthenticated) {
    navigate(`/login?redirect=${pathname}`, { replace: true });
  }

  return (
    <div className="max-w-md mx-auto mt-20 p-8 bg-white rounded-xl shadow-md">
      <h1 className="text-2xl font-bold mb-4 text-gray-800">
        Veify Agent Login
      </h1>
      <p className="mb-6 text-gray-600">Please login to agent</p>

      {success ? (
        <div className="mb-4 p-4 bg-green-100 text-green-800 rounded">
          <p>Success: {success.message}</p>
          <p>
            Agent ID:{' '}
            <strong className="text-blue-600">{success.agent_id}</strong>
          </p>
          <p className="mt-4 text-gray-500 text-sm">
            You can close this browser tab.
          </p>
          <p className="mt-2 text-gray-500 text-sm">
            Or{' '}
            <Link
              to="/studio"
              className="text-blue-600 underline hover:text-blue-800">
              return to Studio home
            </Link>
          </p>
        </div>
      ) : agentId || tempAgentId ? (
        <>
          <p className="mb-4 text-gray-700">
            You are trying to login to agent with ID:{' '}
            <strong className="text-blue-600">{agentId}</strong>
          </p>
          <button
            className={clsx(
              'px-6 py-2 rounded-xl transition-colors font-semibold flex items-center gap-2',
              loading
                ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer',
            )}
            onClick={handleAgentAuth}
            disabled={loading}>
            {loading && (
              <span className="animate-spin">
                <FaSpinner />
              </span>
            )}{' '}
            Continue to Agent
          </button>
        </>
      ) : (
        <p className="text-red-500">No agent ID provided.</p>
      )}
    </div>
  );
};

export default OAuthPage;
