import './App.css';
import { Navigate, Route, Routes } from 'react-router-dom';
import ChatPage from './pages/ChatPage';
import HomePage from './pages/HomePage';

function App() {
  return (
    <Routes>
      <Route element={<HomePage />} path="/" />
      <Route element={<ChatPage />} path="/chat" />
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
}

export default App;
