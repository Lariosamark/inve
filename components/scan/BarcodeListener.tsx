// components/scan/BarcodeListener.tsx
'use client';

import { useEffect, useRef, useState } from 'react';

interface BarcodeListenerProps {
  onBarcodeScanned: (barcode: string) => void;
  enabled?: boolean;
}

export function BarcodeListener({ onBarcodeScanned, enabled = true }: BarcodeListenerProps) {
  const [buffer, setBuffer] = useState('');
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Enter key indicates end of barcode scan
      if (e.key === 'Enter') {
        if (buffer.length > 0) {
          onBarcodeScanned(buffer);
          setBuffer('');
        }
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        return;
      }

      // Build up the barcode buffer
      if (e.key.length === 1) {
        setBuffer(prev => prev + e.key);

        // Clear buffer after 100ms of inactivity (scanners are fast)
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
          setBuffer('');
        }, 100);
      }
    };

    window.addEventListener('keypress', handleKeyPress);

    return () => {
      window.removeEventListener('keypress', handleKeyPress);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [buffer, onBarcodeScanned, enabled]);

  return null;
}