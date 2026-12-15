import { Platform } from 'react-native';

export type PickedFile = { name: string; uri: string };

/**
 * Opens the browser file picker and resolves with the chosen file (web).
 * On iOS/Android, wire this to expo-image-picker / expo-document-picker; for now it resolves null.
 */
export function pickFile(accept = 'image/*,application/pdf'): Promise<PickedFile | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => {
      const f = input.files?.[0];
      resolve(f ? { name: f.name, uri: URL.createObjectURL(f) } : null);
    };
    input.click();
  });
}
