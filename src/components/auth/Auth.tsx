import { useAuthStore } from '../../stores/authStore';
import { Button } from '../ui/Button';

export function AuthButtons() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const loginGoogle = useAuthStore((s) => s.loginGoogle);
  const loginGithub = useAuthStore((s) => s.loginGithub);
  const logout = useAuthStore((s) => s.logout);

  if (loading) {
    return <div className="text-sm text-gray-400">Loading...</div>;
  }

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-400">
          {user.user_metadata?.name || user.email}
        </span>
        <Button variant="ghost" size="sm" onClick={logout}>
          Logout
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="sm" onClick={loginGoogle}>
        Google
      </Button>
      <Button variant="secondary" size="sm" onClick={loginGithub}>
        GitHub
      </Button>
    </div>
  );
}
