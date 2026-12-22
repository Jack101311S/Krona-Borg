// Datorns rike körs i en tom, dold sida (bot.html). Reglerna letar ibland efter knappar och rutor som inte finns där,
// så de får ett löst element i stället. Laddas före reglerna.
const blankParts = new Map();
document.getElementById = id => {
  if (!blankParts.has(id)) blankParts.set(id, document.createElement('canvas'));
  return blankParts.get(id);
};
