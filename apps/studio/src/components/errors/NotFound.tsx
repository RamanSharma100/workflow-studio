import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared';
import { FaHome, FaRobot } from 'react-icons/fa';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full">
        <div className="relative mb-8 flex justify-center">
          {/* Animated 404 Visual */}
          <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full w-48 h-48 mx-auto -z-10 animate-pulse"></div>
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-2xl flex items-center justify-center transform rotate-12 hover:rotate-0 transition-transform duration-500">
            <FaRobot className="w-16 h-16 text-white" />
          </div>
        </div>

        <h1 className="text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tighter">
          404
        </h1>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
          Page Not Found
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8 text-lg">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="flex-1">
            Go Back
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 flex-1">
            <FaHome />
            Return Home
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
