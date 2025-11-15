import useAuth from '@/hooks/useAuth';
import { Button } from '@/shared/ui';

const HomePage = () => {
  const { user, signOut } = useAuth();
  return (
    <div>
      <h1>Welcome to the Home Page</h1>
      <p>This is the main page of the application.</p>
      {user ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">
            Signed in as {user.email}
          </span>
          <Button onClick={signOut} variant="danger">
            Sign Out
          </Button>
          <Button href="/dashboard" variant="primary">
            Go to Dashboard
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button href="/login" variant="success">
            Login
          </Button>
        </div>
      )}
    </div>
  );
};

export default HomePage;
