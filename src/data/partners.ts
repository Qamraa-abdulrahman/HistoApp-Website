import type { ImageMetadata } from 'astro';
import huawei from '../assets/partners/huawei.svg?url';
import leanMark from '../assets/partners/lean-mark.svg?url';
import leanWord from '../assets/partners/lean-word.svg?url';
import smc from '../assets/partners/specialized-medical-center.png';
import neom from '../assets/partners/neom.png';
import millensys from '../assets/partners/millensys.png';
import moh from '../assets/partners/ministry-of-health.png';
import kfbio from '../assets/partners/kfbio.png';
import solutions from '../assets/partners/solutions-by-stc.png';
import mobily from '../assets/partners/mobily.jpg';
import alfa from '../assets/partners/alfa-labs.jpg';
import msn from '../assets/partners/msn.png';
import go from '../assets/partners/go-telecom.jpg';
import ultimum from '../assets/partners/ultimum.jpg';
import mis from '../assets/partners/mis.jpg';
import astrazeneca from '../assets/partners/astrazeneca.jpg';
import durrat from '../assets/partners/durrat-enma.png';

/** Size and position inside the 256×138 container; crop = [width, height, x, y] as image fractions. */
export interface PartnerPart {
  src: ImageMetadata | string;
  box: [x: number, y: number, w: number, h: number];
  crop?: [number, number, number, number];
}
export interface Partner {
  name: string;
  parts: PartnerPart[];
}

export const partners: Partner[] = [
  { name: 'Huawei', parts: [{ src: huawei, box: [19, 38, 218, 62] }] },
  { name: 'Specialized Medical Center', parts: [{ src: smc, box: [19, 42, 218, 54] }] },
  { name: 'NEOM', parts: [{ src: neom, box: [22, 20, 212, 98] }] },
  { name: 'Lean', parts: [{ src: leanMark, box: [43, 33, 74.28, 71.54] }, { src: leanWord, box: [137.5, 46.53, 74.25, 45.53] }] },
  { name: 'Millensys', parts: [{ src: millensys, box: [32, 21, 192, 96] }] },
  { name: 'Ministry of Health', parts: [{ src: moh, box: [20, 35, 216, 68] }] },
  { name: 'KFBIO', parts: [{ src: kfbio, box: [29, 33, 198, 72] }] },
  { name: 'solutions by stc', parts: [{ src: solutions, box: [5, 20.5, 246, 97], crop: [0.9503, 0.5944, 0.0497, 0.231] }] },
  { name: 'Mobily', parts: [{ src: mobily, box: [23, 21.5, 210, 95], crop: [0.8865, 0.7439, 0.0641, 0.1738] }] },
  { name: 'Alfa Labs', parts: [{ src: alfa, box: [62.5, 8.5, 131, 121], crop: [0.7696, 0.7114, 0.123, 0.1208] }] },
  { name: 'MSN Medical Service Network', parts: [{ src: msn, box: [14, 30.5, 228, 76.9] }] },
  { name: 'GO Telecom', parts: [{ src: go, box: [37.5, 20, 181, 98], crop: [0.8166, 0.4407, 0.123, 0.2819] }] },
  { name: 'Ultimum', parts: [{ src: ultimum, box: [27.5, 18, 201, 102] }] },
  { name: 'MIS', parts: [{ src: mis, box: [25, 25.9, 206, 86.3] }] },
  { name: 'AstraZeneca', parts: [{ src: astrazeneca, box: [21, 18.6, 214, 100.8], crop: [1, 0.4708, 0, 0.3146] }] },
  { name: 'Durrat Enma', parts: [{ src: durrat, box: [46.5, 24.5, 163, 89] }] },
];
