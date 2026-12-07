import { greenPack } from './green.js';
import { practical1, practical2, practical3 } from './practical.js';
import { carbonPack } from './carbon.js';
import { ionicPack } from './ionic.js';
import { soapPack } from './soap.js';
export const REMAINING_STUDY_DATA=Object.fromEntries([greenPack,practical1,practical2,practical3,carbonPack,ionicPack,soapPack]
  .map(pack=>[pack.questions[0].studyFileId,pack]));
