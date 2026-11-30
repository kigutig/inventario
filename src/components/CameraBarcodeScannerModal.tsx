import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Camera, X, RefreshCw, AlertCircle, CheckCircle2, Zap } from 'lucide-react';

interface CameraBarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (sku: string) => void | Promise<void>;
}

const SUPPORTED_FORMATS = [
  BarcodeFormat.CODE_128,
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.CODE_39,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.QR_CODE,
];

export const CameraBarcodeScannerModal: React.FC<CameraBarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastScannedRef = useRef<string | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(false);
  const attemptIdRef = useRef<number>(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [manualCode, setManualCode] = useState<string>('');

  const stopCamera = useCallback(() => {
    setIsScanning(false);
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // Ignora erro ao parar controles
      }
      controlsRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDetectedCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return;

      const now = Date.now();
      const isSameCodeInCooldown =
        lastScannedRef.current === code && now - lastScanTimeRef.current < 1800;

      if (isSameCodeInCooldown) return;

      lastScannedRef.current = code;
      lastScanTimeRef.current = now;
      setLastScanned(code);

      if (navigator.vibrate) {
        navigator.vibrate([100]);
      }

      void onScanRef.current(code);

      setTimeout(() => {
        if (isMountedRef.current && lastScannedRef.current === code) {
          setLastScanned(null);
        }
      }, 1800);
    },
    []
  );

  const startCamera = useCallback(async () => {
    const attemptId = ++attemptIdRef.current;
    stopCamera();
    setErrorMessage(null);
    setHasPermission(null);

    try {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        throw new Error(
          'A câmera exige conexão segura (HTTPS). Acesse o sistema pelo link HTTPS da Vercel ou localhost.'
        );
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Seu navegador não suporta acesso à câmera neste dispositivo.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (!isMountedRef.current || attemptId !== attemptIdRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;

      if (!videoRef.current) {
        throw new Error('Elemento de vídeo não encontrado.');
      }

      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS);

      const codeReader = new BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 250,
        delayBetweenScanSuccess: 1000,
      });

      const controls = await codeReader.decodeFromStream(
        stream,
        videoRef.current,
        (result) => {
          if (result) {
            handleDetectedCode(result.getText());
          }
        }
      );

      if (!isMountedRef.current || attemptId !== attemptIdRef.current) {
        controls.stop();
        return;
      }

      controlsRef.current = controls;
      setHasPermission(true);
      setIsScanning(true);
    } catch (err: unknown) {
      if (attemptId !== attemptIdRef.current) return;
      console.warn('Erro ao acessar câmera:', err);
      stopCamera();
      setHasPermission(false);

      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setErrorMessage(
            'Permissão da câmera negada. Libere o acesso à câmera nas configurações do navegador e tente novamente.'
          );
          return;
        }
        if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setErrorMessage('Nenhuma câmera foi encontrada neste dispositivo.');
          return;
        }
        if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          setErrorMessage('A câmera está sendo usada por outro aplicativo no momento.');
          return;
        }
      }

      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível acessar a câmera. Verifique as permissões do navegador.'
      );
    }
  }, [handleDetectedCode, stopCamera]);

  useEffect(() => {
    isMountedRef.current = isOpen;

    if (!isOpen) {
      stopCamera();
      setLastScanned(null);
      setErrorMessage(null);
      lastScannedRef.current = null;
      lastScanTimeRef.current = 0;
      return;
    }

    void startCamera();

    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim().toUpperCase();
    if (code) {
      void onScan(code);
      setLastScanned(code);
      setManualCode('');
      setTimeout(() => setLastScanned(null), 1500);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80">
      <div className="relative w-full max-w-lg bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-gray-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-gray-800 text-blue-400 shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Leitor por Câmera
              </h2>
              <p className="text-[11px] sm:text-xs text-gray-400 truncate">
                Aponte para o código de barras ou QR Code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition shrink-0"
            title="Fechar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Viewport */}
        <div className="relative flex-1 bg-black min-h-[280px] sm:min-h-[340px] max-h-[420px] flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />

          {/* Mira de leitura */}
          {hasPermission && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="relative w-4/5 max-w-xs h-36 sm:h-40 border-2 border-blue-400/80 rounded-xl flex items-center justify-center">
                <div className="absolute inset-x-3 h-0.5 bg-red-500/80 animate-pulse" />
                <div className="absolute top-2 left-2 text-[10px] font-mono text-blue-300 bg-gray-950/75 px-1.5 py-0.5 rounded">
                  ALINHE O CÓDIGO AQUI
                </div>
              </div>
            </div>
          )}

          {/* Feedback de leitura */}
          {lastScanned && (
            <div className="absolute inset-x-3 top-3 z-20 flex items-center gap-2 bg-green-600/95 text-white font-mono text-xs px-3 py-2 rounded-lg">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Capturado: <strong>{lastScanned}</strong>
              </span>
            </div>
          )}

          {/* Carregando câmera */}
          {hasPermission === null && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-gray-900/90">
              <div className="w-7 h-7 border-3 border-gray-700 border-t-blue-500 rounded-full animate-spin mb-3" />
              <p className="text-xs text-gray-300">Iniciando câmera...</p>
            </div>
          )}

          {/* Mensagem de Erro / Sem Permissão */}
          {hasPermission === false && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-gray-900/95">
              <AlertCircle className="w-10 h-10 text-yellow-400 mb-3" />
              <h3 className="text-sm font-bold text-white mb-1">Câmera Não Acessível</h3>
              <p className="text-xs text-gray-400 max-w-sm mb-4 leading-relaxed">
                {errorMessage || 'Permissão de vídeo negada ou nenhuma câmera detectada.'}
              </p>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-blue-400 rounded-lg text-xs font-semibold border border-gray-700 transition"
              >
                <RefreshCw className="w-4 h-4" /> Tentar Novamente
              </button>
            </div>
          )}
        </div>

        {/* Footer com Entrada Manual & Status */}
        <div className="p-3.5 sm:p-4 border-t border-gray-800 bg-gray-900 flex flex-col gap-2.5">
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Ou digite o SKU manualmente..."
              className="flex-1 min-w-0 bg-gray-800 border border-gray-700 focus:border-blue-500 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-gray-500 outline-none transition"
            />
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition flex items-center gap-1.5 shrink-0"
            >
              <Zap className="w-3.5 h-3.5" /> Enviar
            </button>
          </form>

          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <span>Status: {isScanning ? 'Scanner Ativo' : 'Parado'}</span>
            <span className="hidden sm:inline">ESC para fechar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
