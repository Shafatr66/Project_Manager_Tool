import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { logout, getUser } from '../api';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const user = getUser();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="logo">
        <Link to="/dashboard">Project Manager</Link>
      </div>
      
      {user && (
        <div className="user-menu">
          <button 
            className="user-menu-button" 
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {user.username || user.email}
          </button>
          
          {menuOpen && (
            <div className="dropdown-menu">
              <Link to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <button onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}