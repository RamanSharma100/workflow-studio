import { FaCheckCircle } from 'react-icons/fa';
import { FaClock } from 'react-icons/fa6';

const ActivityIndicator = ({ active }: { active: boolean }) => (
  <div
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
      active
        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }`}>
    {active ? (
      <>
        <FaCheckCircle className="w-3 h-3 mr-1" />
        Active
      </>
    ) : (
      <>
        <FaClock className="w-3 h-3 mr-1" />
        Inactive
      </>
    )}
  </div>
);

export default ActivityIndicator;
