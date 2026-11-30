import React, { useState } from 'react';
import {
  Barcode,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  AlertCircle,
  Database,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const AuthScreen: React.FC = () => {
  const { signIn, signUp, loginAsViewer, isConfigured } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      if (isLogin) {
        const res = await signIn(email, password);
        if (res.error) {
          tratarErroAuth(res.error);
        }
      } else {
        const res = await signUp(email, password);
        if (res.error) {
          tratarErroAuth(res.error);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro na autenticação';
      tratarErroAuth(msg);
    } finally {
      setLoading(false);
    }
  };

  const tratarErroAuth = (erroOriginal: string) => {
    if (erroOriginal.toLowerCase().includes('invalid') && erroOriginal.toLowerCase().includes('email')) {
      setErrorMessage(
        'O validador de e-mail do Supabase requer um endereço de e-mail válido.'
      );
    } else if (erroOriginal.toLowerCase().includes('invalid login credentials')) {
      setErrorMessage('Credenciais incorretas ou usuário ainda não cadastrado.');
    } else {
      setErrorMessage(erroOriginal);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gray-800/60 border border-gray-700/60 rounded-2xl p-8 space-y-6">
        {/* Logo */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gray-800 text-blue-400 border border-gray-700 mb-1">
            <Barcode className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-wide">
            Inventário<span className="text-blue-400">.PRO</span>
          </h1>
          <p className="text-xs text-gray-400">
            Controle de Ativos & Auditoria
          </p>
        </div>

        {/* Indicador Supabase */}
        <div
          className={`flex items-center justify-center gap-1.5 text-xs py-1.5 px-3 rounded-lg border ${
            isConfigured
              ? 'text-green-400 bg-green-900/20 border-green-700/40'
              : 'text-yellow-400 bg-yellow-900/20 border-yellow-700/40'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>{isConfigured ? 'Supabase Conectado' : 'Supabase não configurado'}</span>
        </div>

        {/* Mensagem de Erro */}
        {errorMessage && (
          <div className="bg-red-900/20 border border-red-700/40 text-red-300 text-xs p-3 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Formulário Supabase Auth */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              E-mail
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operador@empresa.com"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Processando...' : isLogin ? 'Entrar' : 'Criar Conta'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorMessage('');
            }}
            className="text-xs text-gray-400 hover:text-blue-400 transition-colors"
          >
            {isLogin ? 'Não tem conta? Criar conta' : 'Já tem conta? Fazer login'}
          </button>
        </div>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-gray-700/60 w-full" />
          <span className="bg-gray-800 px-3 text-[11px] text-gray-500 uppercase tracking-wider shrink-0">
            ou
          </span>
          <div className="border-t border-gray-700/60 w-full" />
        </div>

        {/* Opção de entrar como Visualizador */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={loginAsViewer}
            className="w-full py-2.5 px-4 rounded-lg bg-gray-700/60 hover:bg-gray-700 border border-gray-600/50 text-gray-200 font-semibold text-xs transition flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4 text-blue-400" />
            Entrar como Visualizador
          </button>
          <p className="text-[11px] text-gray-500 text-center">
            Modo somente leitura para acompanhar contagens, produtos e relatórios.
          </p>
        </div>
      </div>
    </div>
  );
};
