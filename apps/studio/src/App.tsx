import AppRouter from './Router';
import ToastContainer from './shared/ui/Toast/ToastContainer';

const App = () => {
  return (
    <div className="App">
      <ToastContainer />
      <AppRouter />
    </div>
  );
};

export default App;
