import React, { useEffect, useState } from 'react';
import {
  Barcode,
  Printer,
  X,
  Search,
  CheckSquare,
  Square,
  Tag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { ItemInventariado, ProdutoCadastro } from '../types/inventory';
import { generateBarcode128Svg } from '../lib/barcode128';

interface BarcodeLabelModalProps {
  isOpen?: boolean;
  produtos: ProdutoCadastro[];
  itensSessao?: ItemInventariado[];
  onClose: () => void;
}

const PAGE_SIZE_OPTIONS = [15, 25, 50, 100];

export const BarcodeLabelModal: React.FC<BarcodeLabelModalProps> = ({
  isOpen = true,
  produtos,
  onClose,
}) => {
  const [busca, setBusca] = useState('');
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [copiasPorItem, setCopiasPorItem] = useState<number>(1);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(25);

  const filtrados = produtos.filter(
    (p) =>
      p.codigo_sku.toLowerCase().includes(busca.toLowerCase()) ||
      p.descricao.toLowerCase().includes(busca.toLowerCase())
  );

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / itensPorPagina));

  useEffect(() => {
    if (paginaAtual > totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }, [paginaAtual, totalPaginas]);

  if (!isOpen) return null;

  const indiceInicio = (paginaAtual - 1) * itensPorPagina;
  const indiceFim = Math.min(indiceInicio + itensPorPagina, filtrados.length);
  const filtradosPaginados = filtrados.slice(indiceInicio, indiceFim);

  const toggleSelect = (sku: string) => {
    setSelecionados((prev) => {
      const copy = new Set(prev);
      if (copy.has(sku)) copy.delete(sku);
      else copy.add(sku);
      return copy;
    });
  };

  const selectAll = () => {
    if (selecionados.size === filtrados.length) {
      setSelecionados(new Set());
    } else {
      setSelecionados(new Set(filtrados.map((p) => p.codigo_sku)));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const itensParaImprimir = produtos.filter((p) => selecionados.has(p.codigo_sku));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm print:p-0 print:bg-white">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl print:border-none print:shadow-none print:max-w-none print:max-h-none print:w-full">
        {/* Topo / Painel de Controle (Oculto na impressão) */}
        <div className="p-3 sm:p-4 border-b border-slate-800 bg-slate-950/60 rounded-t-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white truncate">Gerador de Etiquetas</h2>
                <p className="text-[11px] text-slate-400 truncate">Code 128 compatível com Nonus LW200</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="sm:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handlePrint}
              disabled={itensParaImprimir.length === 0}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-sky-500/20 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Imprimir Etiquetas ({itensParaImprimir.length * copiasPorItem})
            </button>
            <button
              onClick={onClose}
              className="hidden sm:block p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Filtros e Opções (Oculta na impressão) */}
        <div className="p-4 border-b border-slate-800 bg-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar SKU ou descrição..."
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPaginaAtual(1);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400 whitespace-nowrap">Cópias por SKU:</label>
            <input
              type="number"
              min="1"
              max="100"
              value={copiasPorItem}
              onChange={(e) => setCopiasPorItem(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-20 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-center font-mono font-bold text-sky-400 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs text-slate-300 hover:text-white px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
            >
              {selecionados.size === filtrados.length && filtrados.length > 0 ? (
                <>
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" /> Desmarcar Todos
                </>
              ) : (
                <>
                  <Square className="w-3.5 h-3.5" /> Selecionar Todos ({filtrados.length})
                </>
              )}
            </button>
          </div>
        </div>

        {/* Conteúdo: Seletor à esquerda e Prévia das Etiquetas à direita */}
        <div className="flex-1 overflow-y-auto md:overflow-hidden grid grid-cols-1 md:grid-cols-12 print:block">
          {/* Coluna 1: Lista de Seleção (Oculta na impressão) */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col max-h-[42vh] md:max-h-none overflow-hidden print:hidden bg-slate-950/40">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Catálogo ({filtrados.length})
              </p>
              <select
                value={itensPorPagina}
                onChange={(e) => {
                  setItensPorPagina(Number(e.target.value));
                  setPaginaAtual(1);
                }}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-sky-500"
                title="Itens por página"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size} / pág
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {filtradosPaginados.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 text-center">Nenhum produto encontrado.</p>
              ) : (
                filtradosPaginados.map((p) => {
                  const isSelected = selecionados.has(p.codigo_sku);
                  return (
                    <div
                      key={p.id}
                      onClick={() => toggleSelect(p.codigo_sku)}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-sky-500/10 border-sky-500/40 text-slate-100'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="mt-0.5 rounded border-slate-700 text-sky-500 focus:ring-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-sky-400">{p.codigo_sku}</span>
                          <span className="text-[10px] text-slate-500 font-mono">Saldo: {p.estoque_sistema}</span>
                        </div>
                        <p className="truncate text-[11px] text-slate-300 mt-0.5">{p.descricao}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {filtrados.length > 0 && (
              <div className="p-2.5 px-3 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {indiceInicio + 1}–{indiceFim} de {filtrados.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
                    disabled={paginaAtual <= 1}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:pointer-events-none transition"
                    title="Página anterior"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-slate-300 px-1">
                    {paginaAtual}/{totalPaginas}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))}
                    disabled={paginaAtual >= totalPaginas}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:pointer-events-none transition"
                    title="Próxima página"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Coluna 2: Prévia das Etiquetas Prontas para Impressão */}
          <div className="md:col-span-7 overflow-y-auto p-4 sm:p-6 bg-slate-950 print:p-0 print:overflow-visible print:bg-white print:w-full">
            <div className="flex items-center justify-between mb-3 print:hidden">
              <span className="text-xs text-slate-400 font-medium">
                Prévia de Impressão: <strong className="text-white">{itensParaImprimir.length * copiasPorItem} etiquetas</strong>
              </span>
            </div>

            {itensParaImprimir.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-800 rounded-2xl text-slate-500">
                <Barcode className="w-12 h-12 stroke-[1.5] text-slate-700 mb-2" />
                <p className="text-xs">Selecione um ou mais produtos ao lado para gerar as etiquetas.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:grid-cols-2 print:gap-2">
                {itensParaImprimir.flatMap((prod) =>
                  Array.from({ length: copiasPorItem }).map((_, idx) => (
                    <div
                      key={`${prod.codigo_sku}-${idx}`}
                      className="p-3 bg-white border border-slate-300 rounded-lg shadow-sm text-slate-900 flex flex-col items-center text-center page-break-inside-avoid print:border-slate-400"
                    >
                      <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase block w-full truncate">
                        PATRIMÔNIO // ATIVO INDUSTRIAL
                      </span>
                      <p className="text-xs font-black text-slate-900 line-clamp-1 mt-0.5 w-full">
                        {prod.descricao}
                      </p>
                      <div
                        className="my-1.5 flex justify-center"
                        dangerouslySetInnerHTML={{
                          __html: generateBarcode128Svg(prod.codigo_sku, 190, 48, true),
                        }}
                      />
                      <div className="w-full flex items-center justify-between text-[9px] font-mono text-slate-600 border-t border-slate-200 pt-1 mt-1">
                        <span>REF: {prod.codigo_fornecedor || 'S/N'}</span>
                        <span>CONTROLE DE ATIVOS</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
