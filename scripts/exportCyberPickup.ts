import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildCyberPickupAssembly } from '../src/world/CyberPickupModel';

// Minimal FileReader polyfill for Three.js GLTFExporter binary export in Node
if (typeof globalThis.FileReader === 'undefined') {
  class NodeFileReader {
    public result: ArrayBuffer | string | null = null;
    public onloadend: (() => void) | null = null;
    public onload: (() => void) | null = null;
    public onerror: ((err: unknown) => void) | null = null;

    readAsArrayBuffer(blob: Blob): void {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          this.onload?.();
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }

    readAsDataURL(blob: Blob): void {
      blob
        .arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
          this.onload?.();
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }
  }
  (globalThis as unknown as { FileReader: typeof NodeFileReader }).FileReader = NodeFileReader;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '../public/models/vehicles');
const outFile = path.join(outDir, 'cyber-pickup.glb');

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const handles = buildCyberPickupAssembly({ isSoftwareGl: false, finish: 'stainless', pbrMaps: null });
  handles.root.updateMatrixWorld(true);

  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(handles.root, { binary: true });
  const bytes = Buffer.from(glbBuffer as ArrayBuffer);
  fs.writeFileSync(outFile, bytes);
  handles.dispose();

  console.log(`Exported ${outFile} (${bytes.byteLength} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
