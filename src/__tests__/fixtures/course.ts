import type { Course } from '../../engine/course';

const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 3, 4, 4, 3, 4, 4];
const INDEX = [5, 17, 11, 1, 7, 15, 9, 13, 3, 14, 4, 10, 16, 8, 2, 12, 18, 6];

/** A real 18-hole card, for checking the scorecard reader and the scoring. It isn't part of the app. */
export const SAMPLE_COURSE: Course = {
  id: 'sample',
  name: 'Sample Course',
  holes: PAR.map((par, i) => ({ number: i + 1, par, index: INDEX[i]! })),
  tees: [
    { name: 'White', colour: '#ffffff', yards: [382, 290, 204, 356, 491, 294, 335, 114, 398, 335, 329, 169, 108, 348, 366, 154, 275, 298] },
    { name: 'Yellow', colour: '#f8cf73', yards: [340, 271, 155, 350, 491, 273, 321, 114, 380, 326, 321, 169, 105, 348, 362, 154, 263, 286] },
    { name: 'Blue', colour: '#b5dfe8', yards: [340, 263, 182, 342, 449, 270, 280, 122, 380, 338, 318, 162, 104, 307, 352, 144, 243, 266] },
  ],
};
