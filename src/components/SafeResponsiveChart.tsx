import React, { useEffect, useRef, useState } from 'react';
import { ResponsiveContainer } from 'recharts';

interface SafeResponsiveChartProps {
  className?: string;
  height?: number;
  children: React.ReactNode;
}

export const SafeResponsiveChart: React.FC<SafeResponsiveChartProps> = ({
  className = '',
  height = 256,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.floor(rect.width);
      const nextH = Math.floor(rect.height || height);
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nextW = Math.floor(entry.contentRect.width);
        const nextH = Math.floor(entry.contentRect.height || height);
        setSize((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
        );
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [height]);

  const ready = size.width > 0 && size.height > 0;

  return (
    <div
      ref={containerRef}
      className={`w-full min-w-0 ${className}`}
      style={{ minHeight: `${height}px` }}
    >
      {ready && (
        <ResponsiveContainer
          width="100%"
          height={size.height}
          minWidth={1}
          minHeight={1}
          initialDimension={{ width: size.width, height: size.height }}
        >
          {children}
        </ResponsiveContainer>
      )}
    </div>
  );
};
