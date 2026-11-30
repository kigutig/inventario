import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { ProdutoCadastro } from '../types/inventory';

interface ProductsViewProps {
  produtos: ProdutoCadastro[];
  readOnly?: boolean;
  onOpenManageModal: () => void;
  onDeleteProduto: (id: string) => Promise<void>;
}

const PAGE_SIZE_OPTIONS = [15, 25, 50, 100];

export const ProductsView: React.FC<ProductsViewProps> = ({
  produtos,
  readOnly = false,
  onOpenManageModal,
  onDeleteProduto,
}) => {
  const [busca, setBusca] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(25);

  const produtosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return produtos;

    return produtos.filter(
      (p) =>
        p.codigo_sku.toLowerCase().includes(termo) ||
        p.descricao.toLowerCase().includes(termo) ||
        (p.codigo_fornecedor && p.codigo_fornecedor.toLowerCase().includes(termo))
    );
  }, [produtos, busca]);

  const totalPaginas = Math.max(1, Math.ceil(produtosFiltrados.length / itensPorPagina));

  // Garante que a página atual não ultrapasse o total quando filtros/exclusões ocorrem
  useEffect(() => {
    if (paginaAtual > totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }, [paginaAtual, totalPaginas]);

  const indiceInicio = (paginaAtual - 1) * itensPorPagina;
  const indiceFim = Math.min(indiceInicio + itensPorPagina, produtosFiltrados.length);
  const produtosPaginados = produtosFiltrados.slice(indiceInicio, indiceFim);

  const handleBuscaChange = (valor: string) => {
    setBusca(valor);
    setPaginaAtual(1);
  };

  const handleItensPorPaginaChange = (novoTamanho: number) => {
    setItensPorPagina(novoTamanho);
    setPaginaAtual(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Cadastro de Produtos & Ativos</h2>
          <p className="text-xs text-gray-500">
            Base teórica de estoque e custos ({produtos.length.toLocaleString('pt-BR')} cadastrados)
          </p>
        </div>

        {!readOnly && (
          <button
            onClick={onOpenManageModal}
            className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            Abrir Painel de Gestão & Importação
          </button>
        )}
      </div>

      {/* Barra de busca e tamanho de página */}
      <div className="bg-gray-800/40 border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => handleBuscaChange(e.target.value)}
              placeholder="Buscar por SKU, descrição ou fornecedor..."
              className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-9 pr-14 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
            />
            {busca && (
              <button
                onClick={() => handleBuscaChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-white"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>Itens por página:</span>
            <select
              value={itensPorPagina}
              onChange={(e) => handleItensPorPaginaChange(Number(e.target.value))}
              className="bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Visualização Mobile em Cards (< md) */}
        <div className="md:hidden divide-y divide-gray-700/30">
          {produtosPaginados.length === 0 ? (
            <div className="py-10 px-4 text-center text-gray-500 text-xs">
              {produtos.length === 0
                ? 'Nenhum produto cadastrado. Abra o painel acima para importar.'
                : 'Nenhum produto encontrado para esta busca.'}
            </div>
          ) : (
            produtosPaginados.map((p) => (
              <div key={`mob-${p.id}`} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-blue-400 text-sm">{p.codigo_sku}</span>
                    <p className="text-xs text-gray-200 mt-0.5 line-clamp-2">{p.descricao}</p>
                  </div>
                  {!readOnly && (
                    <button
                      onClick={() => onDeleteProduto(p.id)}
                      title="Excluir"
                      className="p-1.5 rounded-md text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
                  <span>Forn: <strong className="text-gray-300 font-normal">{p.codigo_fornecedor || '-'}</strong></span>
                  <span className="font-mono">Saldo: <strong className="text-white">{p.estoque_sistema} un</strong></span>
                  <span className="font-mono text-gray-300">
                    {p.custo_unitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Tabela Desktop / Notebook (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-gray-900 text-gray-500 text-[11px] uppercase border-b border-gray-700/50">
              <tr>
                <th className="py-3 px-4">Código SKU</th>
                <th className="py-3 px-4">Descrição Oficial</th>
                <th className="py-3 px-4">Fornecedor</th>
                <th className="py-3 px-4 text-center">Saldo Teórico</th>
                <th className="py-3 px-4 text-right">Custo Unitário</th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/30">
              {produtosPaginados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gray-500">
                    {produtos.length === 0
                      ? 'Nenhum produto cadastrado. Abra o painel acima para importar.'
                      : 'Nenhum produto encontrado para esta busca.'}
                  </td>
                </tr>
              ) : (
                produtosPaginados.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-800/40">
                    <td className="py-2.5 px-4 font-mono font-semibold text-blue-400">{p.codigo_sku}</td>
                    <td className="py-2.5 px-4 text-gray-200">{p.descricao}</td>
                    <td className="py-2.5 px-4 text-gray-500 text-xs">{p.codigo_fornecedor || '-'}</td>
                    <td className="py-2.5 px-4 text-center font-mono text-gray-400">{p.estoque_sistema} un</td>
                    <td className="py-2.5 px-4 text-right font-mono text-gray-400">
                      {p.custo_unitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      {!readOnly ? (
                        <button
                          onClick={() => onDeleteProduto(p.id)}
                          title="Excluir"
                          className="p-1 rounded-md text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-xs text-gray-600">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé de paginação */}
        {produtosFiltrados.length > 0 && (
          <div className="p-3 px-4 bg-gray-900/50 border-t border-gray-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-400">
            <span>
              Exibindo <strong className="text-white">{indiceInicio + 1}</strong>–
              <strong className="text-white">{indiceFim}</strong> de{' '}
              <strong className="text-white">{produtosFiltrados.length.toLocaleString('pt-BR')}</strong> produtos
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
                disabled={paginaAtual <= 1}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700/50 text-gray-300 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Anterior
              </button>

              <span className="px-3 py-1 font-mono text-gray-300">
                Página <strong className="text-white">{paginaAtual}</strong> de{' '}
                <strong className="text-white">{totalPaginas}</strong>
              </span>

              <button
                type="button"
                onClick={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))}
                disabled={paginaAtual >= totalPaginas}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700/50 text-gray-300 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                Próxima
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
