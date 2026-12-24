import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../infra/supabase';

export const LoginGate = ({ children }: { children: ReactNode }) => {
  const [logged, setLogged] = useState(!supabase);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((_e, session) => setLogged(!!session));
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  if (logged) return <>{children}</>;
  const enter = async () => {
    const r = await supabase!.auth.signInWithPassword({ email, password });
    setError(r.error ? 'Usuário ou senha inválidos, ou serviço indisponível.' : '');
  };
  return (
    <form className="splash" onSubmit={(e) => { e.preventDefault(); void enter(); }}>
      <h1>Acesso da equipe</h1>
      <label>Usuário (e-mail) <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Senha <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button type="submit">Entrar</button>
      {error && <p className="alert">{error}</p>}
    </form>
  );
};
