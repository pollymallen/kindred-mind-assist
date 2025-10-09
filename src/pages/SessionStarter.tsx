import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const SessionStarter = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is authenticated
    const checkAuth = async () => {
      try {
        const response = await fetch('http://localhost:3001/auth/session', {
          credentials: 'include'
        });
        const data = await response.json();

        if (data.authenticated) {
          // Authenticated - show dashboard
          navigate("/dashboard");
        } else {
          // Not authenticated - show login
          navigate("/login");
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        navigate("/login");
      }
    };

    checkAuth();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  );
};

export default SessionStarter;
