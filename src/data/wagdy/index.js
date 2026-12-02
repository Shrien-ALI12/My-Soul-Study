import { spectroscopicPack } from './spectroscopic.js';
import { functionalGroupsPack } from './functionalGroups.js';
import { elementAnalysisPack } from './elementAnalysis.js';
import { hydroxylPack } from './hydroxyl.js';
import { structuralPack } from './structural.js';

// Keep the catalog's existing file order; no official lecture numbering is implied.
export const WAGDY_STUDY_DATA = Object.fromEntries([
  spectroscopicPack, functionalGroupsPack, elementAnalysisPack, hydroxylPack, structuralPack
].map(pack => [pack.questions[0].studyFileId, pack]));
