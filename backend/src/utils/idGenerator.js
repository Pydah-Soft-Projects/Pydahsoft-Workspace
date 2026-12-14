const generateNextId = async (Model, fieldName, prefix, padLength = 3, separator = '-') => {
  const fullPrefix = `${prefix}${separator}`;
  const escaped = fullPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${escaped}(\\d+)$`, 'i');

  const docs = await Model.find({ [fieldName]: { $regex: `^${escaped}` } })
    .select(fieldName)
    .lean();

  let maxNum = 0;
  for (const doc of docs) {
    const val = doc[fieldName];
    if (typeof val === 'string') {
      const m = val.match(regex);
      if (m && m[1]) {
        const n = parseInt(m[1], 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
  }

  let candidateNum = maxNum + 1;
  while (true) {
    const candidate = `${fullPrefix}${String(candidateNum).padStart(padLength, '0')}`;
    const exists = await Model.exists({ [fieldName]: candidate });
    if (!exists) return candidate;
    candidateNum++;
  }
};

module.exports = { generateNextId };

