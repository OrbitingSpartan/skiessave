// Places a save can be moved to. Each one is a spot the game itself uses.
// Sky spots: [name, x, y, z, heading in degrees]
export const SKY_SPOTS = [
  ["Pirate Isle", 1595, 23, -892, 0], ["Shrine Island", 2251, -21, 1095, 222], ["Maramba", -1688, -39, 2000, 250],
  ["Temple of Pyrynn", -3577, -40, 2479, 299], ["Daccat's Island", -4345, 42, 6819, 338],
  ["Nasrad", -3207, 0, 3527, 0], ["Crescent Isle", -4011, 15, 5513, 478], ["Pirate Isle", 1536, 8, -805, 88],
  ["Shrine Island", 2215, -37, 1130, -162], ["Gordo's Bistro", 3986, 25, 4085, -360],
  ["Horteka", 5289, 119, 579, 716], ["Ilchymis' Island", -61, 364, -6335, 0],
  ["King's Hideout", 5528, 90, 2065, 712], ["Maw of Tartas", -1153, 61, 6154, -90],
  ["Moon Stone Mountain", 6170.3613, 40.6163, -1556.2932, 200], ["Rixis", 6905.478, 71.7852, 2479.6108, 746.8066],
  ["Ryu-kan's Island", -7133, -5, -3599, 80], ["Sailors' Island", 555, -5, 2657, 37],
  ["Temple of Pyrynn", -3652, -42, 2516, 302], ["Crescent Isle", -4048, 14, 5584, 125],
  ["Esperanza", -2109, -78, -524, 0], ["Glacia", 2895, 57, -4827, 533], ["Mount Kazai", -6699, 271, 5106, 404],
  ["Tenkou Island", -7092, 223, -5846, 413], ["Yafutoma", -7170, -31, 3859, 357],
  ["Hamachou Island", -4167, 370, -2965, -348], ["Lower City Valua", 671.5, -7.6, 4942, 248],
  ["Tenkou Island", -7090.4204, 289.3283, -5850.0703, 412], ["Crescent Isle", -4027, 10, 5627, 145],
  ["Esperanza", -2112, -79, -562, 4], ["Lower City Valua", 547.5, -7.5, 4724, 241],
  ["Sailors' Island", 567, -5, 2662, 35],
];

// The sky map has one version per part of the story: its letter -> [spots, towns to land in] reachable then
export const SKY = {
  a: [[0, 1], ["002a", "103a"]],
  b: [[2, 3], ["008b"]],
  c: [[4, 5], ["017a"]],
  d: [[6, 4, 5], ["017a"]],
  e: [[7], ["002a"]],
  f: [[0, 8], ["004a", "103a"]],
  g: [[6, 4, 9, 10, 11, 12, 2, 13, 14, 5, 0, 15, 16, 17, 8, 18], ["002c", "004a", "008b", "010a", "017a", "103a", "111a"]],
  h: [[10, 2, 14, 0, 15, 17, 8, 18], ["004a", "008b", "010a", "103a", "111a"]],
  j: [[19, 4, 20, 21, 9, 10, 11, 12, 2, 13, 14, 22, 5, 0, 15, 16, 17, 8, 18, 23, 24], ["002c", "004a", "008b", "010a", "017e", "018b", "020a", "103a", "111a", "121a"]],
  k: [[19, 4, 20, 21, 9, 25, 10, 11, 12, 26, 2, 13, 14, 22, 5, 0, 15, 16, 17, 8, 18, 27, 24], ["002c", "004a", "005a", "008b", "010a", "017e", "018b", "020a", "103a", "111a", "121a", "126a"]],
  l: [[28, 4, 29, 21, 9, 25, 10, 11, 12, 30, 2, 13, 14, 22, 5, 0, 15, 16, 31, 1, 3, 27, 24], ["002c", "004a", "005a", "008b", "010a", "017e", "018b", "020a", "103a", "111a", "121a", "126a"]],
  m: [[6, 5], ["017a"]],
  o: [[19, 4, 20, 21, 9, 25, 10, 11, 12, 30, 2, 13, 14, 22, 5, 0, 15, 16, 17, 8, 18, 27, 24], ["002c", "004a", "005a", "008b", "010a", "017e", "018b", "020a", "103a", "111a", "121a", "126a"]],
  p: [[19, 4, 20, 21, 9, 25, 10, 11, 12, 2, 13, 14, 22, 5, 0, 15, 16, 17, 8, 18, 27, 24], ["002c", "004a", "008b", "010a", "017e", "018b", "020a", "103a", "111a", "121a", "126a"]],
  q: [[19, 4, 20, 21, 9, 25, 10, 11, 12, 2, 13, 14, 22, 5, 0, 15, 16, 17, 8, 18, 27, 24], ["002c", "004a", "008b", "010a", "017e", "018b", "020a", "103a", "111a", "121a", "126a"]],
};

export const TOWNS = [
  ["002a", "Pirate Isle"], ["002c", "Pirate Isle (after the attack)"], ["002d", "Pirate Isle, underground port"],
  ["004a", "Sailors' Island, inn"], ["005a", "Lower City Valua"], ["008a", "Maramba, inn"],
  ["008b", "Maramba, port"], ["010a", "Horteka"], ["013b", "Nasrad, inn"], ["017a", "Crescent Isle, port"],
  ["017e", "Crescent Isle (rebuilt)"], ["018a", "Esperanza, inn"], ["018b", "Esperanza, port"],
  ["020a", "Tenkou Island"], ["103a", "Shrine Island"], ["111a", "Moon Stone Mountain"], ["121a", "Mount Kazai"],
  ["126a", "Dangral Island"],
];
