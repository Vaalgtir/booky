import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { useRef } from 'react';
import { useTheme } from '../../lib/theme';

interface DrawingContent {
  elements?: readonly unknown[];
  files?: Record<string, unknown>;
}

/** Schéma à main levée (Excalidraw). Enregistre les éléments et les images collées. */
export default function DrawingEditor({
  content,
  readOnly,
  onChange,
}: {
  content: unknown;
  readOnly: boolean;
  onChange: (content: DrawingContent) => void;
}) {
  const { resolved } = useTheme();
  const initial = (content as DrawingContent) ?? {};
  const lastVersion = useRef<string>('');

  return (
    <div className="h-full w-full">
      <Excalidraw
        theme={resolved}
        langCode="fr-FR"
        viewModeEnabled={readOnly}
        initialData={{
          // biome-ignore lint/suspicious/noExplicitAny: type interne d'Excalidraw
          elements: (initial.elements ?? []) as any,
          // biome-ignore lint/suspicious/noExplicitAny: type interne d'Excalidraw
          files: (initial.files ?? {}) as any,
          appState: { viewBackgroundColor: resolved === 'dark' ? '#212328' : '#ffffff' },
          scrollToContent: true,
        }}
        onChange={(elements, _appState, files) => {
          if (readOnly) return;
          const sig = elements.map((e) => `${e.id}:${e.version}`).join(',') + Object.keys(files).length;
          if (sig === lastVersion.current) return;
          const first = lastVersion.current === '';
          lastVersion.current = sig;
          if (first) return;
          onChange({ elements: elements.filter((e) => !e.isDeleted), files });
        }}
        UIOptions={{
          canvasActions: { loadScene: false, saveToActiveFile: false, export: { saveFileToDisk: true } },
        }}
      />
    </div>
  );
}
