import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { getAhaLogoExcelPngBytes } from './ahaLogoBase64';

/**
 * MS-OVBA Compressor & Decompressor ([MS-OVBA] 2.4.1)
 * + MS-CFB v3 OLE2 Compound File Binary Writer ([MS-CFB])
 * + OPC .xlsx -> .xlsm Patcher with embedded xl/vbaProject.bin
 */

const SIGNATURE_MS_CFB = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const SECTOR_SIZE = 512;
const MINI_SECTOR_SIZE = 64;
const MINI_STREAM_CUTOFF = 4096;
const FREESECT = 0xffffffff;
const ENDOFCHAIN = 0xfffffffe;
const FATSECT = 0xfffffffd;
const NOSTREAM = 0xffffffff;

function encodeWin1252(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[i] = code <= 0xff ? code : 0x3f; // '?' fallback for non-ANSI chars
  }
  return bytes;
}

function encodeUtf16Le(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length * 2);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[i * 2] = code & 0xff;
    bytes[i * 2 + 1] = (code >> 8) & 0xff;
  }
  return bytes;
}

class ByteWriter {
  private buf: number[] = [];

  writeU8(v: number): void {
    this.buf.push(v & 0xff);
  }

  writeU16(v: number): void {
    this.buf.push(v & 0xff, (v >> 8) & 0xff);
  }

  writeU32(v: number): void {
    this.buf.push(v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff);
  }

  writeBytes(bytes: Uint8Array | number[]): void {
    for (let i = 0; i < bytes.length; i++) {
      this.buf.push(bytes[i] & 0xff);
    }
  }

  writeAnsi(text: string): void {
    this.writeBytes(encodeWin1252(text));
  }

  writeUtf16Le(text: string): void {
    this.writeBytes(encodeUtf16Le(text));
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buf);
  }
}

/**
 * [MS-OVBA] 2.4.1.3 Compression Algorithm
 */
export function compressVbaContainer(source: Uint8Array): Uint8Array {
  const out: number[] = [0x01]; // SignatureByte

  let pos = 0;
  while (pos < source.length || (source.length === 0 && pos === 0)) {
    const chunkLen = Math.min(4096, source.length - pos);
    const chunk = source.subarray(pos, pos + chunkLen);
    const compressedBody: number[] = [];

    let cur = 0;
    while (cur < chunk.length) {
      let flagByte = 0;
      const tokenBytes: number[] = [];

      for (let bit = 0; bit < 8 && cur < chunk.length; bit++) {
        let bestLen = 0;
        let bestOffset = 0;

        if (cur > 0) {
          let bitCount = 4;
          if (cur > 16) {
            bitCount = Math.ceil(Math.log2(cur));
          }
          const lengthMask = 0xffff >>> bitCount;
          const maxMatchLen = Math.min(lengthMask + 3, chunk.length - cur);
          const maxLookback = Math.min(1 << bitCount, cur);

          if (maxMatchLen >= 3) {
            for (let dist = 1; dist <= maxLookback; dist++) {
              const cand = cur - dist;
              if (
                chunk[cand] !== chunk[cur] ||
                chunk[cand + 1] !== chunk[cur + 1] ||
                chunk[cand + 2] !== chunk[cur + 2]
              ) {
                continue;
              }
              let len = 3;
              while (len < maxMatchLen && chunk[cand + len] === chunk[cur + len]) {
                len++;
              }
              if (len > bestLen) {
                bestLen = len;
                bestOffset = dist;
                if (bestLen === maxMatchLen) break;
              }
            }
          }
        }

        if (bestLen >= 3) {
          flagByte |= 1 << bit;
          let bitCount = 4;
          if (cur > 16) {
            bitCount = Math.ceil(Math.log2(cur));
          }
          const copyToken = (((bestOffset - 1) << (16 - bitCount)) | (bestLen - 3)) & 0xffff;
          tokenBytes.push(copyToken & 0xff, (copyToken >> 8) & 0xff);
          cur += bestLen;
        } else {
          tokenBytes.push(chunk[cur]);
          cur += 1;
        }
      }

      compressedBody.push(flagByte);
      for (let i = 0; i < tokenBytes.length; i++) {
        compressedBody.push(tokenBytes[i]);
      }
    }

    if (chunkLen === 4096 && compressedBody.length > 4096) {
      // Write Uncompressed chunk (CompressedFlag = 0, signature = 0x3000, size - 3 = 4095)
      const header = 0x3fff;
      out.push(header & 0xff, (header >> 8) & 0xff);
      for (let i = 0; i < chunk.length; i++) {
        out.push(chunk[i]);
      }
    } else {
      // CompressedFlag = 1, signature = 0xB000, CompressedChunkSize = 2 + compressedBody.length
      // Stored value = CompressedChunkSize - 3 = compressedBody.length - 1
      const storedSize = Math.max(0, compressedBody.length - 1);
      const header = 0xb000 | (storedSize & 0x0fff);
      out.push(header & 0xff, (header >> 8) & 0xff);
      for (let i = 0; i < compressedBody.length; i++) {
        out.push(compressedBody[i]);
      }
    }

    pos += chunkLen;
    if (source.length === 0) break;
  }

  return new Uint8Array(out);
}

/**
 * [MS-OVBA] 2.4.1.2 Decompression Algorithm (untuk pengujian round-trip).
 */
export function decompressVbaContainer(container: Uint8Array): Uint8Array {
  if (container.length === 0 || container[0] !== 0x01) {
    throw new Error('Invalid MS-OVBA compressed container signature.');
  }
  const out: number[] = [];
  let idx = 1;

  while (idx + 1 < container.length) {
    const header = container[idx] | (container[idx + 1] << 8);
    idx += 2;
    const chunkSize = (header & 0x0fff) + 3;
    const compressedFlag = (header & 0x8000) !== 0;
    const dataEnd = Math.min(container.length, idx + chunkSize - 2);
    const chunkStartOut = out.length;

    if (!compressedFlag) {
      for (let i = 0; i < 4096 && idx < dataEnd; i++) {
        out.push(container[idx++]);
      }
    } else {
      while (idx < dataEnd) {
        const flagByte = container[idx++];
        for (let bit = 0; bit < 8 && idx < dataEnd; bit++) {
          if ((flagByte & (1 << bit)) === 0) {
            out.push(container[idx++]);
          } else {
            if (idx + 1 >= dataEnd) break;
            const token = container[idx] | (container[idx + 1] << 8);
            idx += 2;
            const decompressedCurrent = out.length - chunkStartOut;
            let bitCount = 4;
            if (decompressedCurrent > 16) {
              bitCount = Math.ceil(Math.log2(decompressedCurrent));
            }
            const lengthMask = 0xffff >>> bitCount;
            const offsetMask = ~lengthMask & 0xffff;
            const length = (token & lengthMask) + 3;
            const offset = ((token & offsetMask) >> (16 - bitCount)) + 1;
            const copyStart = out.length - offset;
            for (let k = 0; k < length; k++) {
              out.push(out[copyStart + k]);
            }
          }
        }
      }
    }
    idx = dataEnd;
  }

  return new Uint8Array(out);
}

interface CfbNodeInput {
  name: string;
  type: 'storage' | 'stream';
  data?: Uint8Array;
  clsid?: number[];
  children?: CfbNodeInput[];
}

interface FlatCfbNode {
  id: number;
  name: string;
  objectType: number; // 1=Storage, 2=Stream, 5=Root
  color: number; // 0=Red, 1=Black
  leftSiblingId: number;
  rightSiblingId: number;
  childId: number;
  clsid?: number[];
  startSector: number;
  size: number;
  data: Uint8Array;
}

function compareCfbNames(a: string, b: string): number {
  if (a.length !== b.length) return a.length - b.length;
  const ua = a.toUpperCase();
  const ub = b.toUpperCase();
  for (let i = 0; i < ua.length; i++) {
    const ca = ua.charCodeAt(i);
    const cb = ub.charCodeAt(i);
    if (ca !== cb) return ca - cb;
  }
  return 0;
}

/**
 * Build an MS-CFB Red-Black BST for a sorted sibling list.
 * All internal nodes BLACK, deepest partial level RED so black-height is uniform and no adjacent reds exist.
 */
function buildSiblingTree(
  nodes: FlatCfbNode[],
  start: number,
  end: number,
  depth: number,
  maxFullDepth: number
): number {
  if (start > end) return NOSTREAM;
  const mid = Math.floor((start + end) / 2);
  const node = nodes[mid];
  node.color = depth > maxFullDepth ? 0 : 1; // 0 = Red, 1 = Black
  node.leftSiblingId = buildSiblingTree(nodes, start, mid - 1, depth + 1, maxFullDepth);
  node.rightSiblingId = buildSiblingTree(nodes, mid + 1, end, depth + 1, maxFullDepth);
  return node.id;
}

function assignSiblingLinks(siblingNodes: FlatCfbNode[]): number {
  if (siblingNodes.length === 0) return NOSTREAM;
  const sorted = [...siblingNodes].sort((a, b) => compareCfbNames(a.name, b.name));
  const maxFullDepth = Math.floor(Math.log2(sorted.length));
  const rootId = buildSiblingTree(sorted, 0, sorted.length - 1, 1, maxFullDepth);
  if (rootId !== NOSTREAM) {
    const rootNode = sorted.find((n) => n.id === rootId);
    if (rootNode) rootNode.color = 1; // Root must always be black
  }
  return rootId;
}

/**
 * Serialize a tree of storages & streams into a compliant MS-CFB v3 binary.
 */
export function buildCompoundFileBinary(rootChildren: CfbNodeInput[]): Uint8Array {
  const flatNodes: FlatCfbNode[] = [];

  const rootNode: FlatCfbNode = {
    id: 0,
    name: 'Root Entry',
    objectType: 5,
    color: 1,
    leftSiblingId: NOSTREAM,
    rightSiblingId: NOSTREAM,
    childId: NOSTREAM,
    startSector: ENDOFCHAIN,
    size: 0,
    data: new Uint8Array(0),
  };
  flatNodes.push(rootNode);

  function addChildren(parent: FlatCfbNode, items: CfbNodeInput[]): void {
    const created: FlatCfbNode[] = [];
    for (const item of items) {
      const node: FlatCfbNode = {
        id: flatNodes.length,
        name: item.name,
        objectType: item.type === 'storage' ? 1 : 2,
        color: 1,
        leftSiblingId: NOSTREAM,
        rightSiblingId: NOSTREAM,
        childId: NOSTREAM,
        clsid: item.clsid,
        startSector: item.type === 'stream' && (item.data?.length || 0) === 0 ? ENDOFCHAIN : 0,
        size: item.type === 'stream' ? item.data?.length || 0 : 0,
        data: item.data || new Uint8Array(0),
      };
      flatNodes.push(node);
      created.push(node);
      if (item.type === 'storage' && item.children && item.children.length > 0) {
        addChildren(node, item.children);
      }
    }
    parent.childId = assignSiblingLinks(created);
  }

  addChildren(rootNode, rootChildren);

  // Allocate MiniStream for streams < MINI_STREAM_CUTOFF (and > 0)
  const miniFat: number[] = [];
  const miniStreamChunks: Uint8Array[] = [];
  let nextMiniSector = 0;

  for (const node of flatNodes) {
    if (node.objectType === 2 && node.size > 0 && node.size < MINI_STREAM_CUTOFF) {
      const sectorCount = Math.ceil(node.size / MINI_SECTOR_SIZE);
      node.startSector = nextMiniSector;
      for (let i = 0; i < sectorCount; i++) {
        const chunk = new Uint8Array(MINI_SECTOR_SIZE);
        const slice = node.data.subarray(i * MINI_SECTOR_SIZE, (i + 1) * MINI_SECTOR_SIZE);
        chunk.set(slice);
        miniStreamChunks.push(chunk);
        miniFat.push(i === sectorCount - 1 ? ENDOFCHAIN : nextMiniSector + 1);
        nextMiniSector++;
      }
    }
  }

  const miniStreamBytes = new Uint8Array(miniStreamChunks.length * MINI_SECTOR_SIZE);
  for (let i = 0; i < miniStreamChunks.length; i++) {
    miniStreamBytes.set(miniStreamChunks[i], i * MINI_SECTOR_SIZE);
  }
  rootNode.size = miniStreamBytes.length;

  // Regular sectors array (512 bytes per sector)
  const sectors: Uint8Array[] = [];
  const fat: number[] = [];

  function allocRegularStream(bytes: Uint8Array): number {
    if (bytes.length === 0) return ENDOFCHAIN;
    const startSec = sectors.length;
    const secCount = Math.ceil(bytes.length / SECTOR_SIZE);
    for (let i = 0; i < secCount; i++) {
      const sec = new Uint8Array(SECTOR_SIZE);
      sec.set(bytes.subarray(i * SECTOR_SIZE, (i + 1) * SECTOR_SIZE));
      const curIdx = sectors.length;
      sectors.push(sec);
      fat.push(i === secCount - 1 ? ENDOFCHAIN : curIdx + 1);
    }
    return startSec;
  }

  // 1. MiniStream in Root Entry
  rootNode.startSector = allocRegularStream(miniStreamBytes);

  // 2. Streams >= MINI_STREAM_CUTOFF
  for (const node of flatNodes) {
    if (node.objectType === 2 && node.size >= MINI_STREAM_CUTOFF) {
      node.startSector = allocRegularStream(node.data);
    }
  }

  // 3. MiniFAT sectors
  let firstMiniFatSector = ENDOFCHAIN;
  let numMiniFatSectors = 0;
  if (miniFat.length > 0) {
    const miniFatEntriesPerSector = SECTOR_SIZE / 4; // 128
    numMiniFatSectors = Math.ceil(miniFat.length / miniFatEntriesPerSector);
    const paddedMiniFat = new Uint8Array(numMiniFatSectors * SECTOR_SIZE);
    const view = new DataView(paddedMiniFat.buffer);
    for (let i = 0; i < numMiniFatSectors * miniFatEntriesPerSector; i++) {
      view.setUint32(i * 4, i < miniFat.length ? miniFat[i] : FREESECT, true);
    }
    firstMiniFatSector = allocRegularStream(paddedMiniFat);
  }

  // 4. Directory sectors (4 entries of 128 bytes per 512-byte sector)
  const dirEntryCountPadded = Math.ceil(flatNodes.length / 4) * 4;
  const dirBytes = new Uint8Array(dirEntryCountPadded * 128);
  const dirView = new DataView(dirBytes.buffer);

  for (let i = 0; i < flatNodes.length; i++) {
    const n = flatNodes[i];
    const off = i * 128;
    const nameUtf16 = encodeUtf16Le(n.name.slice(0, 31));
    dirBytes.set(nameUtf16, off);
    dirView.setUint16(off + 0x40, nameUtf16.length + 2, true); // includes UTF-16 null
    dirBytes[off + 0x42] = n.objectType;
    dirBytes[off + 0x43] = n.color;
    dirView.setUint32(off + 0x44, n.leftSiblingId, true);
    dirView.setUint32(off + 0x48, n.rightSiblingId, true);
    dirView.setUint32(off + 0x4c, n.childId, true);
    // Write storage CLSID at offset 0x50..0x5F when specified (required for MSForms UserForm storages)
    if (n.clsid && n.clsid.length === 16) {
      for (let b = 0; b < 16; b++) {
        dirBytes[off + 0x50 + b] = n.clsid[b];
      }
    }
    dirView.setUint32(off + 0x74, n.startSector, true);
    dirView.setUint32(off + 0x78, n.size >>> 0, true);
    dirView.setUint32(off + 0x7c, 0, true);
  }
  const firstDirSector = allocRegularStream(dirBytes);

  // 5. FAT sectors (128 uint32 entries per 512-byte sector)
  const entriesPerFatSec = SECTOR_SIZE / 4; // 128
  let numFatSectors = Math.max(1, Math.ceil(fat.length / entriesPerFatSec));
  while (Math.ceil((fat.length + numFatSectors) / entriesPerFatSec) > numFatSectors) {
    numFatSectors++;
  }

  const fatSectorIndices: number[] = [];
  for (let i = 0; i < numFatSectors; i++) {
    const idx = sectors.length;
    fatSectorIndices.push(idx);
    sectors.push(new Uint8Array(SECTOR_SIZE));
    fat.push(FATSECT);
  }

  for (let s = 0; s < numFatSectors; s++) {
    const secView = new DataView(sectors[fatSectorIndices[s]].buffer);
    for (let j = 0; j < entriesPerFatSec; j++) {
      const globalIdx = s * entriesPerFatSec + j;
      secView.setUint32(j * 4, globalIdx < fat.length ? fat[globalIdx] : FREESECT, true);
    }
  }

  // 6. Header Sector (512 bytes)
  const header = new Uint8Array(SECTOR_SIZE);
  const hView = new DataView(header.buffer);
  header.set(SIGNATURE_MS_CFB, 0);
  hView.setUint16(0x18, 0x003e, true); // MinorVersion
  hView.setUint16(0x1a, 0x0003, true); // MajorVersion 3
  hView.setUint16(0x1c, 0xfffe, true); // Little Endian
  hView.setUint16(0x1e, 0x0009, true); // SectorShift 512
  hView.setUint16(0x20, 0x0006, true); // MiniSectorShift 64
  hView.setUint32(0x28, 0, true); // DirectorySectors (0 for v3)
  hView.setUint32(0x2c, numFatSectors, true);
  hView.setUint32(0x30, firstDirSector, true);
  hView.setUint32(0x34, 0, true);
  hView.setUint32(0x38, MINI_STREAM_CUTOFF, true);
  hView.setUint32(0x3c, firstMiniFatSector, true);
  hView.setUint32(0x40, numMiniFatSectors, true);
  hView.setUint32(0x44, ENDOFCHAIN, true); // FirstDIFATSectorLocation
  hView.setUint32(0x48, 0, true); // NumberOfDIFATSectors

  for (let i = 0; i < 109; i++) {
    hView.setUint32(0x4c + i * 4, i < fatSectorIndices.length ? fatSectorIndices[i] : FREESECT, true);
  }

  const totalOut = new Uint8Array((1 + sectors.length) * SECTOR_SIZE);
  totalOut.set(header, 0);
  for (let i = 0; i < sectors.length; i++) {
    totalOut.set(sectors[i], (i + 1) * SECTOR_SIZE);
  }
  return totalOut;
}

export interface VbaUserFormSpec {
  name: string;
  caption?: string;
  widthPt?: number;
  heightPt?: number;
  sourceCode: string;
}

export interface VbaProjectBuildOptions {
  projectName?: string;
  workbookCodeName?: string;
  sheetCodeNames: string[];
  moduleName: string;
  moduleCode: string;
  extraModules?: { name: string; code: string }[];
  workbookCode: string;
  userForms?: VbaUserFormSpec[];
}

interface VbaModuleSpec {
  name: string;
  isDocument: boolean;
  isUserForm?: boolean;
  sourceCode: string;
}

function writeReferenceRecord(
  w: ByteWriter,
  name: string,
  libid: string
): void {
  const nameAnsi = encodeWin1252(name);
  const nameUtf16 = encodeUtf16Le(name);
  const libidAnsi = encodeWin1252(libid);

  // REFERENCENAME (0x0016)
  w.writeU16(0x0016);
  w.writeU32(nameAnsi.length);
  w.writeBytes(nameAnsi);
  w.writeU16(0x003e);
  w.writeU32(nameUtf16.length);
  w.writeBytes(nameUtf16);

  // REFERENCEREGISTERED (0x000D)
  w.writeU16(0x000d);
  w.writeU32(4 + libidAnsi.length + 4 + 2);
  w.writeU32(libidAnsi.length);
  w.writeBytes(libidAnsi);
  w.writeU32(0); // Reserved1
  w.writeU16(0); // Reserved2
}

function buildDirStreamRaw(projectName: string, modules: VbaModuleSpec[]): Uint8Array {
  const w = new ByteWriter();
  const projAnsi = encodeWin1252(projectName);

  // PROJECTSYSKIND (Win32 = 1)
  w.writeU16(0x0001);
  w.writeU32(4);
  w.writeU32(0x00000001);

  // PROJECTLCID
  w.writeU16(0x0002);
  w.writeU32(4);
  w.writeU32(0x00000409);

  // PROJECTLCIDINVOKE
  w.writeU16(0x0014);
  w.writeU32(4);
  w.writeU32(0x00000409);

  // PROJECTCODEPAGE (1252)
  w.writeU16(0x0003);
  w.writeU32(2);
  w.writeU16(0x04e4);

  // PROJECTNAME
  w.writeU16(0x0004);
  w.writeU32(projAnsi.length);
  w.writeBytes(projAnsi);

  // PROJECTDOCSTRING
  w.writeU16(0x0005);
  w.writeU32(0);
  w.writeU16(0x0040);
  w.writeU32(0);

  // PROJECTHELPFILEPATH
  w.writeU16(0x0006);
  w.writeU32(0);
  w.writeU16(0x003d);
  w.writeU32(0);

  // PROJECTHELPCONTEXT
  w.writeU16(0x0007);
  w.writeU32(4);
  w.writeU32(0);

  // PROJECTLIBFLAGS
  w.writeU16(0x0008);
  w.writeU32(4);
  w.writeU32(0);

  // PROJECTVERSION ([MS-OVBA] 2.3.4.2.1.11)
  w.writeU16(0x0009);
  w.writeU32(4); // Reserved = 4
  w.writeU32(1); // VersionMajor
  w.writeU16(1); // VersionMinor

  // PROJECTCONSTANTS
  w.writeU16(0x000c);
  w.writeU32(0);
  w.writeU16(0x003c);
  w.writeU32(0);

  // Standard Reference (stdole only; VBA & Excel are built-in hosts, avoiding fragile MSO.DLL paths)
  writeReferenceRecord(
    w,
    'stdole',
    '*\\G{00020430-0000-0000-C000-000000000046}#2.0#0#C:\\Windows\\SysWOW64\\stdole2.tlb#OLE Automation'
  );

  // Microsoft Forms 2.0 Object Library (required when embedding UserForms like frmGerbangAkses)
  if (modules.some((m) => m.isUserForm)) {
    writeReferenceRecord(
      w,
      'MSForms',
      '*\\G{0D452EE1-E08F-101A-852E-02608C4D0BB4}#2.0#0#C:\\Windows\\SysWOW64\\FM20.DLL#Microsoft Forms 2.0 Object Library'
    );
  }

  // PROJECTMODULES
  w.writeU16(0x000f);
  w.writeU32(2);
  w.writeU16(modules.length);

  // PROJECTCOOKIE
  w.writeU16(0x0013);
  w.writeU32(2);
  w.writeU16(0xffff);

  for (const mod of modules) {
    const modAnsi = encodeWin1252(mod.name);
    const modUtf16 = encodeUtf16Le(mod.name);

    // MODULENAME
    w.writeU16(0x0019);
    w.writeU32(modAnsi.length);
    w.writeBytes(modAnsi);

    // MODULENAMEUNICODE
    w.writeU16(0x0047);
    w.writeU32(modUtf16.length);
    w.writeBytes(modUtf16);

    // MODULESTREAMNAME
    w.writeU16(0x001a);
    w.writeU32(modAnsi.length);
    w.writeBytes(modAnsi);
    w.writeU16(0x0032);
    w.writeU32(modUtf16.length);
    w.writeBytes(modUtf16);

    // MODULEDOCSTRING
    w.writeU16(0x001c);
    w.writeU32(0);
    w.writeU16(0x0048);
    w.writeU32(0);

    // MODULEOFFSET (TextOffset = 0 because no PerformanceCache precedes source)
    w.writeU16(0x0031);
    w.writeU32(4);
    w.writeU32(0);

    // MODULEHELPCONTEXT
    w.writeU16(0x001e);
    w.writeU32(4);
    w.writeU32(0);

    // MODULECOOKIE
    w.writeU16(0x002c);
    w.writeU32(2);
    w.writeU16(0xffff);

    // MODULETYPE: 0x0022 Document, 0x0021 Procedural
    w.writeU16(mod.isDocument ? 0x0022 : 0x0021);
    w.writeU32(0);

    // Module Terminator
    w.writeU16(0x002b);
    w.writeU32(0);
  }

  // Dir Terminator
  w.writeU16(0x0010);
  w.writeU32(0);

  return w.toUint8Array();
}

function normalizeVbaCrlf(code: string): string {
  return String(code || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '\r\n');
}

function makeDocumentModuleSource(name: string, isWorkbook: boolean, bodyCode: string): string {
  const baseGuid = isWorkbook
    ? '0{00020819-0000-0000-C000-000000000046}'
    : '0{00020820-0000-0000-C000-000000000046}';
  const header = [
    `Attribute VB_Name = "${name}"`,
    `Attribute VB_Base = "${baseGuid}"`,
    'Attribute VB_GlobalNameSpace = False',
    'Attribute VB_Creatable = False',
    'Attribute VB_PredeclaredId = True',
    'Attribute VB_Exposed = True',
    'Attribute VB_TemplateDerived = False',
    'Attribute VB_Customizable = True',
  ].join('\r\n');
  const cleanBody = normalizeVbaCrlf(bodyCode).trim();
  return `${header}\r\n${cleanBody || 'Option Explicit'}\r\n`;
}

function makeStandardModuleSource(moduleName: string, moduleCode: string): string {
  const cleanBody = normalizeVbaCrlf(moduleCode);
  return `Attribute VB_Name = "${moduleName}"\r\n${cleanBody}\r\n`;
}

const MSFORMS_FORM_CLSID_BYTES: number[] = [
  0xf0, 0x69, 0x2a, 0xc6, 0xdc, 0x16, 0xce, 0x11, 0x9e, 0x98, 0x00, 0xaa, 0x00, 0x57, 0x4a, 0x4f,
];

function makeUserFormModuleSource(formName: string, formCode: string): string {
  const header = [
    `Attribute VB_Name = "${formName}"`,
    'Attribute VB_Base = "0{C62A69F0-16DC-11CE-9E98-00AA00574A4F}{4A4D4154-484C-4142-9001-20260A1A0001}"',
    'Attribute VB_GlobalNameSpace = False',
    'Attribute VB_Creatable = False',
    'Attribute VB_PredeclaredId = True',
    'Attribute VB_Exposed = False',
    'Attribute VB_TemplateDerived = False',
    'Attribute VB_Customizable = False',
  ].join('\r\n');
  const cleanBody = normalizeVbaCrlf(formCode).trim();
  return `${header}\r\n${cleanBody || 'Option Explicit'}\r\n`;
}

/**
 * Build minimal [MS-OFORMS] 2.2.10 FormControl stream (`f`) with 0 design-time controls.
 * Controls and exact dimensions/colors are applied dynamically in UserForm_Initialize.
 */
function buildEmptyFormFStream(): Uint8Array {
  const w = new ByteWriter();
  // [MS-OFORMS] 2.2.10.2 FormPropMask:
  //   bit 1 (0x00000002): fBackColor (4 bytes)
  //   bit 3 (0x00000008): fNextAvailableID (4 bytes)
  // Keeping ExtraDataBlock empty avoids Excel ActiveX Designer size/type mismatches.
  const propMask = 0x00000002 | 0x00000008;
  const body = new ByteWriter();
  body.writeU32(propMask);
  body.writeU32(0x00f4fbf6); // BackColor (BGR for #F6FBF4)
  body.writeU32(1); // NextAvailableID

  const bodyBytes = body.toUint8Array();

  // FormControl header: MinorVersion (0x00), MajorVersion (0x04), cbForm (2 bytes LE)
  w.writeU8(0x00);
  w.writeU8(0x04);
  w.writeU16(bodyBytes.length);
  w.writeBytes(bodyBytes);

  // [MS-OFORMS] 2.2.10.4 FormControl footer (no design-time sites):
  w.writeU32(0); // CountOfSites
  w.writeU32(0); // TotalSizeOfSiteData

  return w.toUint8Array();
}

function buildFormCompObjStream(): Uint8Array {
  const w = new ByteWriter();
  // CompObjHeader
  w.writeU16(0x0001); // Reserved1
  w.writeU16(0xfffe); // ByteOrder
  w.writeU32(0x00000a03); // Version
  w.writeU32(0xffffffff); // Reserved2
  // CLSID of Microsoft Forms 2.0 Form: {C62A69F0-16DC-11CE-9E98-00AA00574A4F}
  w.writeBytes(MSFORMS_FORM_CLSID_BYTES);
  const userType = 'Microsoft Forms 2.0 Form\0';
  w.writeU32(userType.length);
  w.writeAnsi(userType);
  // ClipboardFormat = 0 (absent)
  w.writeU32(0);
  // Reserved / ProgID: EmbeddedObject.Forms.Form.1
  const progId = 'Forms.Form.1\0';
  w.writeU32(progId.length);
  w.writeAnsi(progId);
  // UnicodeMarker
  w.writeU32(0x71b239f4);
  w.writeU32(0); // AnsiClipboardFormat
  w.writeU32(0); // Reserved1
  w.writeU32(0); // Reserved2
  return w.toUint8Array();
}

function buildFormVbFrameStream(spec: VbaUserFormSpec): Uint8Array {
  const widthPt = spec.widthPt ?? 468;
  const heightPt = spec.heightPt ?? 392;
  const clientWidthTwips = Math.round(widthPt * 20);
  const clientHeightTwips = Math.round(heightPt * 20);
  const safeCaption = String(spec.caption || 'AHA MATH LAB - Gerbang Akses Interaktif').replace(
    /"/g,
    ''
  );
  const text = [
    'VERSION 5.00',
    `Begin {C62A69F0-16DC-11CE-9E98-00AA00574A4F} ${spec.name} `,
    `   Caption         =   "${safeCaption}"`,
    `   ClientHeight    =   ${clientHeightTwips}`,
    '   ClientLeft      =   120',
    '   ClientTop       =   465',
    `   ClientWidth     =   ${clientWidthTwips}`,
    "   StartUpPosition =   1  'CenterOwner",
    '   TypeInfoVer     =   1',
    'End',
    '',
  ].join('\r\n');
  return encodeWin1252(text);
}

/**
 * Bangun binary xl/vbaProject.bin yang valid ([MS-OVBA] + [MS-CFB]).
 */
export function buildVbaProjectBin(options: VbaProjectBuildOptions): Uint8Array {
  const projectName = (options.projectName || 'AHA_MATH_LAB')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .slice(0, 31);
  const workbookCodeName = options.workbookCodeName || 'ThisWorkbook';
  const cleanModName = (options.moduleName || 'Mod_AHA_Sheet')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .slice(0, 31);

  const uniqueSheetNames: string[] = [];
  const usedNames = new Set<string>([workbookCodeName, cleanModName]);
  for (let i = 0; i < options.sheetCodeNames.length; i++) {
    let candidate = (options.sheetCodeNames[i] || `Sheet${i + 1}`)
      .replace(/[^A-Za-z0-9_]/g, '_')
      .slice(0, 31);
    if (!candidate || /^[0-9]/.test(candidate)) candidate = `Sheet${i + 1}`;
    while (usedNames.has(candidate)) {
      candidate = `Sheet_${usedNames.size + 1}`;
    }
    usedNames.add(candidate);
    uniqueSheetNames.push(candidate);
  }

  const userForms = (options.userForms || []).map((uf) => ({
    ...uf,
    name: uf.name.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 31) || 'frmGerbangAkses',
  }));

  const extraMods = (options.extraModules || [])
    .filter((em) => em && em.name && em.code)
    .map((em) => {
      let safeName = em.name.replace(/[^A-Za-z0-9_]/g, '_').slice(0, 31) || 'Mod_Extra';
      if (/^[0-9]/.test(safeName)) safeName = `M_${safeName}`.slice(0, 31);
      while (usedNames.has(safeName)) {
        safeName = `Mod_${usedNames.size + 1}`;
      }
      usedNames.add(safeName);
      return {
        name: safeName,
        isDocument: false,
        sourceCode: makeStandardModuleSource(safeName, em.code),
      };
    });

  const modules: VbaModuleSpec[] = [
    {
      name: workbookCodeName,
      isDocument: true,
      sourceCode: makeDocumentModuleSource(workbookCodeName, true, options.workbookCode),
    },
    ...uniqueSheetNames.map((sName) => ({
      name: sName,
      isDocument: true,
      sourceCode: makeDocumentModuleSource(sName, false, 'Option Explicit'),
    })),
    {
      name: cleanModName,
      isDocument: false,
      sourceCode: makeStandardModuleSource(cleanModName, options.moduleCode),
    },
    ...extraMods,
    ...userForms.map((uf) => ({
      name: uf.name,
      isDocument: true,
      isUserForm: true,
      sourceCode: makeUserFormModuleSource(uf.name, uf.sourceCode),
    })),
  ];

  // 1. PROJECT text stream
  const docModules = modules.filter((m) => m.isDocument && !m.isUserForm);
  const stdModules = modules.filter((m) => !m.isDocument && !m.isUserForm);
  const formModules = modules.filter((m) => m.isUserForm);

  const projectLines = [
    'ID="{A4A77A11-B202-4C11-9D40-20260A1A0001}"',
    ...docModules.map((m) => `Document=${m.name}/&H00000000`),
    ...stdModules.map((m) => `Module=${m.name}`),
    ...(formModules.length > 0
      ? [
          'Package={AC9F2F90-E877-11CE-9F68-00AA00574A4F}',
          ...formModules.map((m) => `BaseClass=${m.name}`),
        ]
      : []),
    `Name="${projectName}"`,
    'HelpContextID="0"',
    'VersionCompatible32="393222000"',
    '',
    '[Host Extender Info]',
    '&H00000001={3832D640-CF90-11CF-8E43-00A0C911005A};VBE;&H00000000',
    ...(formModules.length > 0
      ? ['&H00000002={00020818-0000-0000-C000-000000000046};Excel8.0;&H00000000']
      : []),
    '',
    '[Workspace]',
    ...modules.map((m) => `${m.name}=0, 0, 0, 0, C`),
    '',
  ];
  const projectStreamBytes = encodeWin1252(projectLines.join('\r\n'));

  // 2. PROJECTwm stream
  const pwm = new ByteWriter();
  for (const m of modules) {
    pwm.writeAnsi(m.name);
    pwm.writeU8(0);
    pwm.writeUtf16Le(m.name);
    pwm.writeU16(0);
  }
  pwm.writeU16(0);
  const projectWmBytes = pwm.toUint8Array();

  // 3. _VBA_PROJECT header stream
  const vbaProjectHeader = new Uint8Array([0xcc, 0x61, 0xff, 0xff, 0x00, 0x00, 0x00]);

  // 4. VBA/dir compressed stream
  const dirRaw = buildDirStreamRaw(projectName, modules);
  const dirCompressed = compressVbaContainer(dirRaw);

  // 5. VBA module streams
  const vbaChildren: CfbNodeInput[] = [
    { name: '_VBA_PROJECT', type: 'stream', data: vbaProjectHeader },
    { name: 'dir', type: 'stream', data: dirCompressed },
    ...modules.map((m) => ({
      name: m.name,
      type: 'stream' as const,
      data: compressVbaContainer(encodeWin1252(m.sourceCode)),
    })),
  ];

  // 6. MSForms Designer storages (one per embedded UserForm)
  const formStorages: CfbNodeInput[] = userForms.map((uf) => ({
    name: uf.name,
    type: 'storage' as const,
    clsid: MSFORMS_FORM_CLSID_BYTES,
    children: [
      { name: '\x01CompObj', type: 'stream' as const, data: buildFormCompObjStream() },
      { name: '\x03VBFrame', type: 'stream' as const, data: buildFormVbFrameStream(uf) },
      {
        name: 'f',
        type: 'stream' as const,
        data: buildEmptyFormFStream(),
      },
      { name: 'o', type: 'stream' as const, data: new Uint8Array(0) },
    ],
  }));

  return buildCompoundFileBinary([
    { name: 'VBA', type: 'storage', children: vbaChildren },
    ...formStorages,
    { name: 'PROJECT', type: 'stream', data: projectStreamBytes },
    { name: 'PROJECTwm', type: 'stream', data: projectWmBytes },
  ]);
}

export interface UnblockSheetOptions {
  sheetName?: string;
  moduleTitle?: string;
  appVersion?: string;
}

export interface ConvertXlsmOptions {
  projectName?: string;
  moduleName: string;
  moduleCode: string;
  extraModules?: { name: string; code: string }[];
  workbookCode: string;
  logoPngBytes?: Uint8Array | null;
  userForms?: VbaUserFormSpec[];
  unblockSheet?: UnblockSheetOptions;
}

function escapeXmlText(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseStyleSectionCount(xml: string, tagName: string): number {
  const m = xml.match(new RegExp(`<${tagName}\\b[^>]*count="(\\d+)"`, 'i'));
  if (m) return Number(m[1]) || 0;
  const bodyMatch = xml.match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i'));
  if (!bodyMatch) return 0;
  const childTag =
    tagName === 'fonts'
      ? 'font'
      : tagName === 'fills'
      ? 'fill'
      : tagName === 'borders'
      ? 'border'
      : 'xf';
  const matches = bodyMatch[1].match(new RegExp(`<${childTag}\\b`, 'gi'));
  return matches ? matches.length : 0;
}

function appendXmlToStyleSection(
  stylesXml: string,
  tagName: string,
  itemsXml: string,
  addedCount: number
): { xml: string; baseIndex: number } {
  const baseIndex = parseStyleSectionCount(stylesXml, tagName);
  const newCount = baseIndex + addedCount;
  const selfClosingRe = new RegExp(`<${tagName}\\b([^>]*)\\/>`, 'i');
  const openCloseRe = new RegExp(`<${tagName}\\b([^>]*)>([\\s\\S]*?)<\\/${tagName}>`, 'i');

  const updateCountAttr = (attrs: string): string => {
    if (/count="\d+"/i.test(attrs)) {
      return attrs.replace(/count="\d+"/i, `count="${newCount}"`);
    }
    return `${attrs} count="${newCount}"`;
  };

  if (openCloseRe.test(stylesXml)) {
    const xml = stylesXml.replace(openCloseRe, (_m, attrs, inner) => {
      return `<${tagName}${updateCountAttr(attrs)}>${inner}${itemsXml}</${tagName}>`;
    });
    return { xml, baseIndex };
  }
  if (selfClosingRe.test(stylesXml)) {
    const xml = stylesXml.replace(selfClosingRe, (_m, attrs) => {
      return `<${tagName}${updateCountAttr(attrs)}>${itemsXml}</${tagName}>`;
    });
    return { xml, baseIndex };
  }
  return { xml: stylesXml, baseIndex };
}

async function appendUnblockStylesToZip(zip: JSZip): Promise<{
  sCanvas: number;
  sHeroBrand: number;
  sHeroSub: number;
  sHeroBadge: number;
  sCardHeader: number;
  sCardBody: number;
  sStepNum: number;
  sStepText: number;
  sStepTitle: number;
  sWarnHeader: number;
  sWarnBody: number;
  sTipHeader: number;
  sTipBody: number;
  sFooter: number;
  sSpacerBorder: number;
}> {
  const stylesPath = 'xl/styles.xml';
  let stylesXml =
    (await zip.file(stylesPath)?.async('string')) ||
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>' +
      '</styleSheet>';

  const newFonts = [
    // 0: Hero brand (gold bold 20)
    '<font><b/><sz val="20"/><color rgb="FFF5B02D"/><name val="Segoe UI"/></font>',
    // 1: Hero subtitle (white 10)
    '<font><sz val="10"/><color rgb="FFE2F5EC"/><name val="Segoe UI"/></font>',
    // 2: Hero badge (dark emerald bold 10)
    '<font><b/><sz val="10"/><color rgb="FF064E3B"/><name val="Segoe UI"/></font>',
    // 3: Section header white bold 11
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Segoe UI"/></font>',
    // 4: Step number white bold 12
    '<font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Segoe UI"/></font>',
    // 5: Step title dark slate bold 11
    '<font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Segoe UI"/></font>',
    // 6: Step body slate 10
    '<font><sz val="10"/><color rgb="FF334155"/><name val="Segoe UI"/></font>',
    // 7: Warn header amber-dark bold 10.5
    '<font><b/><sz val="10.5"/><color rgb="FF92400E"/><name val="Segoe UI"/></font>',
    // 8: Warn body amber-dark 9.5
    '<font><sz val="9.5"/><color rgb="FF78350F"/><name val="Segoe UI"/></font>',
    // 9: Tip header emerald bold 10.5
    '<font><b/><sz val="10.5"/><color rgb="FF065F46"/><name val="Segoe UI"/></font>',
    // 10: Footer emerald bold 9
    '<font><b/><sz val="9"/><color rgb="FF064E3B"/><name val="Segoe UI"/></font>',
  ];
  const fRes = appendXmlToStyleSection(stylesXml, 'fonts', newFonts.join(''), newFonts.length);
  stylesXml = fRes.xml;
  const f0 = fRes.baseIndex;

  const newFills = [
    // 0: Canvas light mint #ECFDF5
    '<fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/><bgColor indexed="64"/></patternFill></fill>',
    // 1: Deep emerald #064E3B
    '<fill><patternFill patternType="solid"><fgColor rgb="FF064E3B"/><bgColor indexed="64"/></patternFill></fill>',
    // 2: Emerald accent #059669
    '<fill><patternFill patternType="solid"><fgColor rgb="FF059669"/><bgColor indexed="64"/></patternFill></fill>',
    // 3: Gold badge #F5B02D
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF5B02D"/><bgColor indexed="64"/></patternFill></fill>',
    // 4: White #FFFFFF
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>',
    // 5: Soft mint row #F0FDF4
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF0FDF4"/><bgColor indexed="64"/></patternFill></fill>',
    // 6: Amber warn #FEF3C7
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/><bgColor indexed="64"/></patternFill></fill>',
    // 7: Soft amber body #FFFBEB
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/><bgColor indexed="64"/></patternFill></fill>',
    // 8: Footer mint #D1FAE5
    '<fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/><bgColor indexed="64"/></patternFill></fill>',
    // 9: Red/crimson header #B91C1C
    '<fill><patternFill patternType="solid"><fgColor rgb="FFB91C1C"/><bgColor indexed="64"/></patternFill></fill>',
  ];
  const flRes = appendXmlToStyleSection(stylesXml, 'fills', newFills.join(''), newFills.length);
  stylesXml = flRes.xml;
  const fl0 = flRes.baseIndex;

  const newBorders = [
    // 0: Emerald thin border
    '<border><left style="thin"><color rgb="FF6EE7B7"/></left><right style="thin"><color rgb="FF6EE7B7"/></right><top style="thin"><color rgb="FF6EE7B7"/></top><bottom style="thin"><color rgb="FF6EE7B7"/></bottom><diagonal/></border>',
    // 1: Amber thin border
    '<border><left style="thin"><color rgb="FFF59E0B"/></left><right style="thin"><color rgb="FFF59E0B"/></right><top style="thin"><color rgb="FFF59E0B"/></top><bottom style="thin"><color rgb="FFF59E0B"/></bottom><diagonal/></border>',
    // 2: Emerald card outer (medium bottom/side)
    '<border><left style="thin"><color rgb="FF059669"/></left><right style="thin"><color rgb="FF059669"/></right><top style="thin"><color rgb="FF059669"/></top><bottom style="thin"><color rgb="FF059669"/></bottom><diagonal/></border>',
    // 3: Subtle bottom border
    '<border><left style="thin"><color rgb="FFD1FAE5"/></left><right style="thin"><color rgb="FFD1FAE5"/></right><top style="thin"><color rgb="FFD1FAE5"/></top><bottom style="thin"><color rgb="FF86EFAC"/></bottom><diagonal/></border>',
  ];
  const bRes = appendXmlToStyleSection(stylesXml, 'borders', newBorders.join(''), newBorders.length);
  stylesXml = bRes.xml;
  const b0 = bRes.baseIndex;

  const mkXf = (
    fontId: number,
    fillId: number,
    borderId: number,
    h: 'left' | 'center' | 'right' = 'left',
    v: 'top' | 'center' | 'bottom' = 'center',
    wrap = true,
    indent = 0
  ) =>
    `<xf numFmtId="0" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="${v}" wrapText="${wrap ? 1 : 0}"${indent > 0 ? ` indent="${indent}"` : ''}/></xf>`;

  const newXfs = [
    mkXf(0, fl0 + 0, 0, 'left', 'center', false), // 0: Canvas
    mkXf(f0 + 0, fl0 + 1, 0, 'left', 'center', true, 1), // 1: Hero Brand
    mkXf(f0 + 1, fl0 + 1, 0, 'left', 'center', true, 1), // 2: Hero Sub
    mkXf(f0 + 2, fl0 + 3, b0 + 1, 'center', 'center', true), // 3: Hero Badge
    mkXf(f0 + 3, fl0 + 9, 0, 'left', 'center', true, 1), // 4: Red/Alert Card Header
    mkXf(f0 + 6, fl0 + 4, b0 + 0, 'left', 'center', true, 1), // 5: Card Body White
    mkXf(f0 + 4, fl0 + 2, b0 + 2, 'center', 'center', false), // 6: Step Num Badge
    mkXf(f0 + 5, fl0 + 5, b0 + 3, 'left', 'center', true, 1), // 7: Step Title
    mkXf(f0 + 6, fl0 + 4, b0 + 3, 'left', 'center', true, 1), // 8: Step Text
    mkXf(f0 + 7, fl0 + 6, b0 + 1, 'left', 'center', true, 1), // 9: Warn Header
    mkXf(f0 + 8, fl0 + 7, b0 + 1, 'left', 'center', true, 1), // 10: Warn Body
    mkXf(f0 + 9, fl0 + 8, b0 + 0, 'left', 'center', true, 1), // 11: Tip Header
    mkXf(f0 + 6, fl0 + 5, b0 + 0, 'left', 'center', true, 1), // 12: Tip Body
    mkXf(f0 + 10, fl0 + 8, b0 + 0, 'center', 'center', true), // 13: Footer
    mkXf(f0 + 3, fl0 + 1, b0 + 2, 'left', 'center', true, 1), // 14: Spacer / Emerald Bar
  ];

  const xRes = appendXmlToStyleSection(stylesXml, 'cellXfs', newXfs.join(''), newXfs.length);
  stylesXml = xRes.xml;
  const x0 = xRes.baseIndex;

  zip.file(stylesPath, stylesXml);

  return {
    sCanvas: x0 + 0,
    sHeroBrand: x0 + 1,
    sHeroSub: x0 + 2,
    sHeroBadge: x0 + 3,
    sCardHeader: x0 + 4,
    sCardBody: x0 + 5,
    sStepNum: x0 + 6,
    sStepText: x0 + 8,
    sStepTitle: x0 + 7,
    sWarnHeader: x0 + 9,
    sWarnBody: x0 + 10,
    sTipHeader: x0 + 11,
    sTipBody: x0 + 12,
    sFooter: x0 + 13,
    sSpacerBorder: x0 + 14,
  };
}

function buildInlineCellXml(ref: string, styleIdx: number, text?: string): string {
  if (!text) return `<c r="${ref}" s="${styleIdx}"/>`;
  return `<c r="${ref}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${escapeXmlText(text)}</t></is></c>`;
}

function buildUnblockWorksheetXml(
  styles: Awaited<ReturnType<typeof appendUnblockStylesToZip>>,
  opts: UnblockSheetOptions
): string {
  const modTitle = (opts.moduleTitle || 'AHA MATH LAB').trim();
  const ver = (opts.appVersion || '').trim();
  const cols = ['B', 'C', 'D', 'E', 'F', 'G'];

  const mergedRange = (row: number, startCol: string, endCol: string, styleIdx: number, text: string) => {
    const startIdx = cols.indexOf(startCol);
    const endIdx = cols.indexOf(endCol);
    const cells: string[] = [];
    for (let i = startIdx; i <= endIdx; i++) {
      cells.push(buildInlineCellXml(`${cols[i]}${row}`, styleIdx, i === startIdx ? text : undefined));
    }
    return cells.join('');
  };

  const rowCanvas = (row: number, ht: number) =>
    `<row r="${row}" ht="${ht}" customHeight="1">${['A', ...cols, 'H']
      .map((c) => buildInlineCellXml(`${c}${row}`, styles.sCanvas))
      .join('')}</row>`;

  const stepRows = [
    {
      num: '1',
      title: 'Tutup Microsoft Excel terlebih dahulu',
      desc: 'Pastikan jendela file .xlsm ini ditutup sepenuhnya (klik X di pojok kanan atas) agar file tidak sedang dikunci Windows.',
    },
    {
      num: '2',
      title: 'Klik kanan file .xlsm -> pilih Properties',
      desc: 'Buka folder Downloads / lokasi file Anda di File Explorer, klik kanan file modul ini, lalu pilih menu Properties (Properti).',
    },
    {
      num: '3',
      title: 'Centang "Unblock" -> klik Apply -> klik OK',
      desc: 'Pada tab General di bagian paling bawah (Security), centang kotak Unblock (Buka Blokir), lalu tekan Apply dan OK.',
    },
    {
      num: '4',
      title: 'Buka kembali file & klik "Enable Content"',
      desc: 'Buka ulang file Excel ini. Jika muncul pita kuning di atas, klik Enable Content (Aktifkan Konten) agar sistem lisensi aktif.',
    },
    {
      num: '5',
      title: 'Masukkan Kode Lisensi dari Email Anda',
      desc: 'Setelah Unblock berhasil, sheet panduan ini otomatis tersembunyi dan Gerbang Akses akan muncul. Masukkan kode lisensi secara manual.',
    },
  ];

  const rows: string[] = [];
  rows.push(rowCanvas(1, 14));
  // Hero Banner (Rows 2..3)
  rows.push(
    `<row r="2" ht="38" customHeight="1">` +
      buildInlineCellXml('A2', styles.sCanvas) +
      mergedRange(2, 'B', 'E', styles.sHeroBrand, 'AHA MATH LAB  -  WAJIB UNBLOCK FILE') +
      mergedRange(2, 'F', 'G', styles.sHeroBadge, 'MAKRO BELUM AKTIF') +
      buildInlineCellXml('H2', styles.sCanvas) +
      `</row>`
  );
  rows.push(
    `<row r="3" ht="22" customHeight="1">` +
      buildInlineCellXml('A3', styles.sCanvas) +
      mergedRange(
        3,
        'B',
        'G',
        styles.sHeroSub,
        `Modul: ${modTitle}${ver ? `  |  Versi ${ver}` : ''}  |  Panduan otomatis hilang setelah file di-Unblock & makro diaktifkan`
      ) +
      buildInlineCellXml('H3', styles.sCanvas) +
      `</row>`
  );
  rows.push(rowCanvas(4, 12));

  // Alert Banner Header (Row 5) & Message (Row 6)
  rows.push(
    `<row r="5" ht="26" customHeight="1">` +
      buildInlineCellXml('A5', styles.sCanvas) +
      mergedRange(5, 'B', 'G', styles.sCardHeader, '   PERHATIAN: File ini masih diblokir oleh Windows (Microsoft Excel memblokir makro)') +
      buildInlineCellXml('H5', styles.sCanvas) +
      `</row>`
  );
  rows.push(
    `<row r="6" ht="34" customHeight="1">` +
      buildInlineCellXml('A6', styles.sCanvas) +
      mergedRange(
        6,
        'B',
        'G',
        styles.sCardBody,
        'Sheet Gerbang Akses dan seluruh materi modul sengaja disembunyikan hingga keamanan file dibuka (Unblock). Ikuti 5 langkah mudah di bawah ini sekali saja.'
      ) +
      buildInlineCellXml('H6', styles.sCanvas) +
      `</row>`
  );
  rows.push(rowCanvas(7, 10));

  // Steps Section Header (Row 8)
  rows.push(
    `<row r="8" ht="26" customHeight="1">` +
      buildInlineCellXml('A8', styles.sCanvas) +
      mergedRange(8, 'B', 'G', styles.sSpacerBorder, '   TATA CARA UNBLOCK FILE EXCEL (.XLSM) DI WINDOWS') +
      buildInlineCellXml('H8', styles.sCanvas) +
      `</row>`
  );

  // 5 Step Rows (each uses 2 rows: title + desc, starting Row 9)
  let r = 9;
  const merges: string[] = [
    '<mergeCell ref="B2:E2"/>',
    '<mergeCell ref="F2:G2"/>',
    '<mergeCell ref="B3:G3"/>',
    '<mergeCell ref="B5:G5"/>',
    '<mergeCell ref="B6:G6"/>',
    '<mergeCell ref="B8:G8"/>',
  ];

  for (const st of stepRows) {
    rows.push(
      `<row r="${r}" ht="22" customHeight="1">` +
        buildInlineCellXml(`A${r}`, styles.sCanvas) +
        buildInlineCellXml(`B${r}`, styles.sStepNum, st.num) +
        mergedRange(r, 'C', 'G', styles.sStepTitle, st.title) +
        buildInlineCellXml(`H${r}`, styles.sCanvas) +
        `</row>`
    );
    rows.push(
      `<row r="${r + 1}" ht="28" customHeight="1">` +
        buildInlineCellXml(`A${r + 1}`, styles.sCanvas) +
        buildInlineCellXml(`B${r + 1}`, styles.sStepNum, '') +
        mergedRange(r + 1, 'C', 'G', styles.sStepText, st.desc) +
        buildInlineCellXml(`H${r + 1}`, styles.sCanvas) +
        `</row>`
    );
    merges.push(`<mergeCell ref="B${r}:B${r + 1}"/>`);
    merges.push(`<mergeCell ref="C${r}:G${r}"/>`);
    merges.push(`<mergeCell ref="C${r + 1}:G${r + 1}"/>`);
    r += 2;
  }

  rows.push(rowCanvas(r, 10));
  r += 1;

  // Troubleshooting / Extra Tip Card (Rows r..r+1)
  rows.push(
    `<row r="${r}" ht="24" customHeight="1">` +
      buildInlineCellXml(`A${r}`, styles.sCanvas) +
      mergedRange(r, 'B', 'G', styles.sWarnHeader, '   Opsi "Unblock" tidak muncul di Properties?') +
      buildInlineCellXml(`H${r}`, styles.sCanvas) +
      `</row>`
  );
  rows.push(
    `<row r="${r + 1}" ht="40" customHeight="1">` +
      buildInlineCellXml(`A${r + 1}`, styles.sCanvas) +
      mergedRange(
        r + 1,
        'B',
        'G',
        styles.sWarnBody,
        'Unduh file ke folder komputer terlebih dahulu (jangan dibuka langsung dari pratinjau email/WhatsApp/Google Drive). Jika tetap muncul pita merah, tambahkan folder file tersebut ke File -> Options -> Trust Center -> Trust Center Settings -> Trusted Locations -> Add new location.'
      ) +
      buildInlineCellXml(`H${r + 1}`, styles.sCanvas) +
      `</row>`
  );
  merges.push(`<mergeCell ref="B${r}:G${r}"/>`);
  merges.push(`<mergeCell ref="B${r + 1}:G${r + 1}"/>`);
  r += 2;

  rows.push(rowCanvas(r, 10));
  r += 1;

  // Reassurance Box
  rows.push(
    `<row r="${r}" ht="24" customHeight="1">` +
      buildInlineCellXml(`A${r}`, styles.sCanvas) +
      mergedRange(r, 'B', 'G', styles.sTipHeader, '   Catatan Keamanan & Aktivasi') +
      buildInlineCellXml(`H${r}`, styles.sCanvas) +
      `</row>`
  );
  rows.push(
    `<row r="${r + 1}" ht="32" customHeight="1">` +
      buildInlineCellXml(`A${r + 1}`, styles.sCanvas) +
      mergedRange(
        r + 1,
        'B',
        'G',
        styles.sTipBody,
        'Langkah Unblock hanya perlu dilakukan 1x setelah mengunduh file. Jika makro sudah aktif saat file dibuka, sheet Panduan_Unblock ini akan tersembunyi otomatis dan langsung menampilkan Gerbang Akses.'
      ) +
      buildInlineCellXml(`H${r + 1}`, styles.sCanvas) +
      `</row>`
  );
  merges.push(`<mergeCell ref="B${r}:G${r}"/>`);
  merges.push(`<mergeCell ref="B${r + 1}:G${r + 1}"/>`);
  r += 2;

  rows.push(rowCanvas(r, 10));
  r += 1;

  // Footer
  rows.push(
    `<row r="${r}" ht="24" customHeight="1">` +
      buildInlineCellXml(`A${r}`, styles.sCanvas) +
      mergedRange(
        r,
        'B',
        'G',
        styles.sFooter,
        'AHA MATH LAB  -  Where Math Comes Alive  |  Bantuan: admin@aha-mathlab.com  |  aha-mathlab.com'
      ) +
      buildInlineCellXml(`H${r}`, styles.sCanvas) +
      `</row>`
  );
  merges.push(`<mergeCell ref="B${r}:G${r}"/>`);
  r += 1;
  rows.push(rowCanvas(r, 14));

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheetPr codeName="Sheet_AHA_Unblock"><tabColor rgb="FFB91C1C"/></sheetPr>' +
    '<dimension ref="A1:H' +
    r +
    '"/>' +
    '<sheetViews><sheetView showGridLines="0" tabSelected="1" zoomScale="95" workbookViewId="0"/></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="18"/>' +
    '<cols>' +
    '<col min="1" max="1" width="3.5" customWidth="1"/>' +
    '<col min="2" max="2" width="7.5" customWidth="1"/>' +
    '<col min="3" max="5" width="24" customWidth="1"/>' +
    '<col min="6" max="7" width="16" customWidth="1"/>' +
    '<col min="8" max="8" width="3.5" customWidth="1"/>' +
    '</cols>' +
    `<sheetData>${rows.join('')}</sheetData>` +
    `<mergeCells count="${merges.length}">${merges.join('')}</mergeCells>` +
    '</worksheet>'
  );
}

async function injectUnblockSheetIntoZip(
  zip: JSZip,
  opts: UnblockSheetOptions
): Promise<void> {
  const wbXmlFile = zip.file('xl/workbook.xml');
  const wbRelsFile = zip.file('xl/_rels/workbook.xml.rels');
  if (!wbXmlFile || !wbRelsFile) return;

  const targetName = (opts.sheetName || 'Panduan_Unblock').trim().slice(0, 31) || 'Panduan_Unblock';
  let wbXml = await wbXmlFile.async('string');
  let relsXml = await wbRelsFile.async('string');

  // Parse existing <sheet .../> entries
  const sheetMatches = Array.from(wbXml.matchAll(/<sheet\b([^>]*)\/>/gi));
  let existingIdx = -1;
  let maxSheetId = 0;
  for (let i = 0; i < sheetMatches.length; i++) {
    const attrs = sheetMatches[i][1];
    const idMatch = attrs.match(/sheetId="(\d+)"/i);
    if (idMatch) maxSheetId = Math.max(maxSheetId, Number(idMatch[1]));
    const nameMatch = attrs.match(/name="([^"]+)"/i);
    if (nameMatch && nameMatch[1].trim().toLowerCase() === targetName.toLowerCase()) {
      existingIdx = i;
    }
  }

  let unblockTabIndex = existingIdx;
  if (existingIdx === -1) {
    // Pick next sheet file number & rId without shifting existing sheet indices (safe for definedNames localSheetId!)
    const existingNums = Object.keys(zip.files)
      .map((p) => {
        const m = p.match(/^xl\/worksheets\/sheet(\d+)\.xml$/i);
        return m ? Number(m[1]) : 0;
      })
      .filter((n) => n > 0);
    const nextSheetNum = (existingNums.length > 0 ? Math.max(...existingNums) : 0) + 1;
    const newSheetPath = `xl/worksheets/sheet${nextSheetNum}.xml`;

    const rIds = Array.from(relsXml.matchAll(/Id="rId(\d+)"/gi)).map((m) => Number(m[1]));
    const nextRid = `rId${(rIds.length > 0 ? Math.max(...rIds) : 0) + 1}`;
    const newSheetId = maxSheetId + 1;

    const styles = await appendUnblockStylesToZip(zip);
    const unblockXml = buildUnblockWorksheetXml(styles, opts);
    zip.file(newSheetPath, unblockXml);

    // Register relationship
    const newRel = `<Relationship Id="${nextRid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${nextSheetNum}.xml"/>`;
    relsXml = relsXml.replace('</Relationships>', `${newRel}</Relationships>`);
    zip.file('xl/_rels/workbook.xml.rels', relsXml);

    // Register content type override
    const ctFile = zip.file('[Content_Types].xml');
    if (ctFile) {
      let ctXml = await ctFile.async('string');
      const partName = `/xl/worksheets/sheet${nextSheetNum}.xml`;
      if (!ctXml.includes(partName)) {
        ctXml = ctXml.replace(
          '</Types>',
          `<Override PartName="${partName}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`
        );
        zip.file('[Content_Types].xml', ctXml);
      }
    }

    // Append new <sheet> at the END so existing sheet indices & localSheetId stay 100% intact
    const newSheetTag = `<sheet name="${escapeXmlText(targetName)}" sheetId="${newSheetId}" r:id="${nextRid}"/>`;
    wbXml = wbXml.replace('</sheets>', `${newSheetTag}</sheets>`);
    unblockTabIndex = sheetMatches.length;
  }

  // Mark every sheet EXCEPT Panduan_Unblock as veryHidden so blocked buyers only see the Unblock panel
  wbXml = wbXml.replace(/<sheet\b([^>]*)\/>/gi, (_full, attrs: string) => {
    const nameMatch = attrs.match(/name="([^"]+)"/i);
    const isUnblock = Boolean(
      nameMatch && nameMatch[1].trim().toLowerCase() === targetName.toLowerCase()
    );
    const cleanAttrs = attrs.replace(/\s+state="[^"]*"/gi, '');
    if (isUnblock) {
      return `<sheet${cleanAttrs}/>`;
    }
    return `<sheet${cleanAttrs} state="veryHidden"/>`;
  });

  // Remove tabSelected="1" from all other sheets so Excel never complains about a hidden selected tab
  for (const path of Object.keys(zip.files)) {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/i.test(path)) continue;
    const f = zip.file(path);
    if (!f) continue;
    const sXml = await f.async('string');
    if (sXml.includes('Sheet_AHA_Unblock')) continue;
    if (/tabSelected="1"/i.test(sXml)) {
      zip.file(path, sXml.replace(/\s+tabSelected="1"/gi, ''));
    }
  }

  // Point activeTab & firstSheet to Panduan_Unblock
  if (/<workbookView\b/i.test(wbXml)) {
    wbXml = wbXml.replace(/<workbookView\b([^>]*?)(\/?)>/i, (_full, attrs: string, close: string) => {
      let updated = attrs
        .replace(/\s+activeTab="\d+"/gi, '')
        .replace(/\s+firstSheet="\d+"/gi, '');
      updated += ` firstSheet="${unblockTabIndex}" activeTab="${unblockTabIndex}"`;
      return `<workbookView${updated}${close}>`;
    });
  } else {
    wbXml = wbXml.replace(
      /(<sheets\b)/i,
      `<bookViews><workbookView firstSheet="${unblockTabIndex}" activeTab="${unblockTabIndex}"/></bookViews>$1`
    );
  }

  zip.file('xl/workbook.xml', wbXml);
}

let cachedAhaLogoBytes: Uint8Array | null | undefined;

export async function fetchAhaLogoPngBytes(): Promise<Uint8Array | null> {
  if (cachedAhaLogoBytes !== undefined) return cachedAhaLogoBytes;
  try {
    const arr = getAhaLogoExcelPngBytes();
    cachedAhaLogoBytes = arr.length > 0 ? arr : null;
    return cachedAhaLogoBytes;
  } catch {
    cachedAhaLogoBytes = null;
    return null;
  }
}

/**
 * Mengonversi byte .xlsx (hasil XLSX.write) menjadi .xlsm (Excel Macro-Enabled Workbook)
 * dengan menyematkan xl/vbaProject.bin, memperbarui [Content_Types].xml & xl/_rels/workbook.xml.rels.
 */
export async function convertXlsxBytesToXlsmWithVba(
  xlsxBytes: Uint8Array,
  options: ConvertXlsmOptions
): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(xlsxBytes);

  // 0. Opsional: Tambahkan sheet Panduan_Unblock sebagai satu-satunya sheet visible saat makro diblokir
  if (options.unblockSheet) {
    await injectUnblockSheetIntoZip(zip, options.unblockSheet);
  }

  // 1. Deteksi & pastikan workbookCodeName + sheet codeNames tertulis valid di OOXML
  let workbookCodeName = 'ThisWorkbook';
  const wbXmlFile = zip.file('xl/workbook.xml');
  if (wbXmlFile) {
    let wbXml = await wbXmlFile.async('string');
    const wbCodeMatch = wbXml.match(/<workbookPr[^>]*codeName="([^"]+)"/i);
    if (wbCodeMatch?.[1]) {
      workbookCodeName = wbCodeMatch[1];
    } else if (/<workbookPr\b[^>]*\/>/i.test(wbXml)) {
      wbXml = wbXml.replace(
        /<workbookPr\b([^>]*)\/>/i,
        `<workbookPr$1 codeName="${workbookCodeName}"/>`
      );
      zip.file('xl/workbook.xml', wbXml);
    } else if (/<workbookPr\b[^>]*>/i.test(wbXml)) {
      wbXml = wbXml.replace(
        /<workbookPr\b([^>]*)>/i,
        `<workbookPr$1 codeName="${workbookCodeName}">`
      );
      zip.file('xl/workbook.xml', wbXml);
    } else if (/<fileVersion\b[^>]*\/>/i.test(wbXml)) {
      wbXml = wbXml.replace(
        /(<fileVersion\b[^>]*\/>)/i,
        `$1<workbookPr codeName="${workbookCodeName}"/>`
      );
      zip.file('xl/workbook.xml', wbXml);
    } else {
      wbXml = wbXml.replace(
        /(<workbook\b[^>]*>)/i,
        `$1<workbookPr codeName="${workbookCodeName}"/>`
      );
      zip.file('xl/workbook.xml', wbXml);
    }
  }

  const sheetFiles = Object.keys(zip.files)
    .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] || 0);
      const nb = Number(b.match(/\d+/)?.[0] || 0);
      return na - nb;
    });

  const sheetCodeNames: string[] = [];
  for (let i = 0; i < sheetFiles.length; i++) {
    let sXml = await zip.file(sheetFiles[i])!.async('string');
    const codeMatch = sXml.match(/<sheetPr[^>]*codeName="([^"]+)"/i);
    const codeName = codeMatch?.[1] || `Sheet${i + 1}`;
    if (!codeMatch) {
      if (/<sheetPr\b[^>]*\/>/i.test(sXml)) {
        sXml = sXml.replace(
          /<sheetPr\b([^>]*)\/>/i,
          `<sheetPr$1 codeName="${codeName}"/>`
        );
      } else if (/<sheetPr\b[^>]*>/i.test(sXml)) {
        sXml = sXml.replace(
          /<sheetPr\b([^>]*)>/i,
          `<sheetPr$1 codeName="${codeName}">`
        );
      } else {
        sXml = sXml.replace(
          /(<worksheet\b[^>]*>)/i,
          `$1<sheetPr codeName="${codeName}"/>`
        );
      }
      zip.file(sheetFiles[i], sXml);
    }
    sheetCodeNames.push(codeName);
  }
  if (sheetCodeNames.length === 0) {
    sheetCodeNames.push('Sheet1');
  }

  // 2. Bangun xl/vbaProject.bin
  const vbaBin = buildVbaProjectBin({
    projectName: options.projectName || 'AHA_MATH_LAB',
    workbookCodeName,
    sheetCodeNames,
    moduleName: options.moduleName,
    moduleCode: options.moduleCode,
    extraModules: options.extraModules,
    workbookCode: options.workbookCode,
    userForms: options.userForms,
  });
  zip.file('xl/vbaProject.bin', vbaBin);

  // 3. Perbarui [Content_Types].xml menjadi macroEnabled.main+xml + Override /xl/vbaProject.bin
  const ctFile = zip.file('[Content_Types].xml');
  if (ctFile) {
    let ctXml = await ctFile.async('string');
    ctXml = ctXml.replace(
      /application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet\.main\+xml/g,
      'application/vnd.ms-excel.sheet.macroEnabled.main+xml'
    );
    ctXml = ctXml.replace(
      /<Override[^>]*PartName="\/xl\/vbaProject\.bin"[^>]*\/>/gi,
      ''
    );
    ctXml = ctXml.replace(
      '</Types>',
      '<Override PartName="/xl/vbaProject.bin" ContentType="application/vnd.ms-office.vbaProject"/></Types>'
    );
    zip.file('[Content_Types].xml', ctXml);
  }

  // 4. Tambahkan relasi vbaProject ke xl/_rels/workbook.xml.rels
  const relsPath = 'xl/_rels/workbook.xml.rels';
  const relsFile = zip.file(relsPath);
  if (relsFile) {
    let relsXml = await relsFile.async('string');
    // Hapus relasi vbaProject lama jika ada
    relsXml = relsXml.replace(
      /<Relationship[^>]*Target="vbaProject\.bin"[^>]*\/>/gi,
      ''
    );
    const idMatches = Array.from(relsXml.matchAll(/Id="rId(\d+)"/gi)).map((m) => Number(m[1]));
    const nextRid = (idMatches.length > 0 ? Math.max(...idMatches) : 0) + 1;
    const vbaRel = `<Relationship Id="rId${nextRid}" Type="http://schemas.microsoft.com/office/2006/relationships/vbaProject" Target="vbaProject.bin"/>`;
    relsXml = relsXml.replace('</Relationships>', `${vbaRel}</Relationships>`);
    zip.file(relsPath, relsXml);
  }

  // 4b. Opsional: Sematkan Logo PNG resmi AHA MATH LAB di Sheet 1 (Dashboard)
  if (options.logoPngBytes && options.logoPngBytes.length > 0 && zip.file('xl/worksheets/sheet1.xml')) {
    zip.file('xl/media/logo_aha.png', options.logoPngBytes);

    const drawingXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/spreadsheetml/2006/drawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<xdr:oneCellAnchor>' +
      '<xdr:from><xdr:col>0</xdr:col><xdr:colOff>114300</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>57150</xdr:rowOff></xdr:from>' +
      '<xdr:ext cx="685800" cy="685800"/>' +
      '<xdr:pic>' +
      '<xdr:nvPicPr><xdr:cNvPr id="2" name="AHA_MATH_LAB_Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>' +
      '<xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>' +
      '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="685800" cy="685800"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr>' +
      '</xdr:pic>' +
      '<xdr:clientData/>' +
      '</xdr:oneCellAnchor>' +
      '</xdr:wsDr>';
    zip.file('xl/drawings/drawing1.xml', drawingXml);

    const drawingRelsXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo_aha.png"/>' +
      '</Relationships>';
    zip.file('xl/drawings/_rels/drawing1.xml.rels', drawingRelsXml);

    const sheetRelsPath = 'xl/worksheets/_rels/sheet1.xml.rels';
    const existingSheetRels = zip.file(sheetRelsPath);
    let sheetRelsXml = existingSheetRels
      ? await existingSheetRels.async('string')
      : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    const sIds = Array.from(sheetRelsXml.matchAll(/Id="rId(\d+)"/gi)).map((m) => Number(m[1]));
    const drawingRid = `rId${(sIds.length > 0 ? Math.max(...sIds) : 0) + 1}`;
    sheetRelsXml = sheetRelsXml.replace(
      '</Relationships>',
      `<Relationship Id="${drawingRid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`
    );
    zip.file(sheetRelsPath, sheetRelsXml);

    let sheet1Xml = await zip.file('xl/worksheets/sheet1.xml')!.async('string');
    if (!/xmlns:r=/.test(sheet1Xml)) {
      sheet1Xml = sheet1Xml.replace(
        '<worksheet ',
        '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      );
    }
    sheet1Xml = sheet1Xml.replace(/<drawing[^>]*\/>/gi, '');
    if (/<extLst\b/i.test(sheet1Xml)) {
      sheet1Xml = sheet1Xml.replace(
        /<extLst\b/i,
        `<drawing r:id="${drawingRid}"/><extLst`
      );
    } else {
      sheet1Xml = sheet1Xml.replace(
        /<\/worksheet>/,
        `<drawing r:id="${drawingRid}"/></worksheet>`
      );
    }
    zip.file('xl/worksheets/sheet1.xml', sheet1Xml);

    const ctXmlFile = zip.file('[Content_Types].xml');
    if (ctXmlFile) {
      let ct2 = await ctXmlFile.async('string');
      if (!/Extension="png"/i.test(ct2)) {
        ct2 = ct2.replace('</Types>', '<Default Extension="png" ContentType="image/png"/></Types>');
      }
      if (!/PartName="\/xl\/drawings\/drawing1\.xml"/i.test(ct2)) {
        ct2 = ct2.replace(
          '</Types>',
          '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>'
        );
      }
      zip.file('[Content_Types].xml', ct2);
    }
  }

  return await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export async function convertWorkbookToXlsmBytes(
  wb: XLSX.WorkBook,
  options: ConvertXlsmOptions
): Promise<Uint8Array> {
  const xlsxBytes = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as Uint8Array;
  return convertXlsxBytesToXlsmWithVba(xlsxBytes, options);
}

export function triggerUint8ArrayDownload(
  bytes: Uint8Array,
  filename: string,
  mimeType = 'application/vnd.ms-excel.sheet.macroEnabled.12'
): void {
  const blob = new Blob([bytes as unknown as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
