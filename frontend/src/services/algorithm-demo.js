/** Synthetic classification demonstrations. */

export const records = [
  [-2.4, -1.5, 0], [-1.8, 0.4, 0],
  [-1.2, -0.8, 0], [-0.5, 1.8, 0],
  [0.4, -1.7, 0], [0.3, 0.9, 1],
  [1.1, -0.3, 1], [1.6, 1.6, 1],
  [2.1, -1.2, 1], [2.5, 0.7, 1],
];

export const query = [0.8, 0.7];

const sigmoid = z => 1 / (1 + Math.exp(-z));

export const rate = rows =>
  rows.reduce((sum, row) => sum + row[2], 0)
  / rows.length;

export const gini = rows => {
  const p = rate(rows);
  return 2 * p * (1 - p);
};

/** Optimize a simplified logistic model. */
export function logistic(iterations) {
  let weight = 0;
  let bias = 0;

  for (let i = 0; i < iterations; i++) {
    let dw = 0;
    let db = 0;

    for (const [x, , label] of records) {
      const error = sigmoid(weight * x + bias) - label;
      dw += error * x;
      db += error;
    }

    weight -= 0.3 * dw / records.length;
    bias -= 0.3 * db / records.length;
  }

  const predict = x => sigmoid(weight * x + bias);

  const loss = records.reduce((sum, [x, , label]) => {
    const p = Math.max(
      1e-12, Math.min(1 - 1e-12, predict(x))
    );

    return sum - label * Math.log(p)
      - (1 - label) * Math.log(1 - p);
  }, 0) / records.length;

  return {
    weight, bias, predict, loss,
    score: predict(query[0]),
  };
}

/** Search one-level tree splits. */
export function splits(rows, features = [0, 1]) {
  const candidates = [];

  for (const feature of features) {
    const values = [...new Set(rows.map(r => r[feature]))]
      .sort((a, b) => a - b);

    for (let i = 0; i < values.length - 1; i++) {
      const threshold = (values[i] + values[i + 1]) / 2;
      const left = rows.filter(r => r[feature] <= threshold);
      const right = rows.filter(r => r[feature] > threshold);

      const impurity = (
        left.length * gini(left) +
        right.length * gini(right)
      ) / rows.length;

      const leaf = query[feature] <= threshold
        ? left : right;

      candidates.push({
        feature, threshold, left, right,
        impurity, score: rate(leaf),
      });
    }
  }

  return candidates.sort(
    (a, b) => a.impurity - b.impurity
  );
}

/** Illustrate bootstrap aggregation with three small trees. */
export function forest() {
  const samples = [
    [0, 0, 2, 3, 4, 5, 6, 6, 8, 9],
    [1, 1, 2, 3, 5, 5, 6, 7, 8, 9],
    [0, 1, 3, 4, 4, 5, 7, 8, 9, 9],
  ];

  const trees = samples.map((ids, i) => {
    const rows = ids.map(id => records[id]);
    return { rows, ...splits(rows, [i % 2])[0] };
  });

  return {
    trees,
    score: trees.reduce(
      (sum, tree) => sum + tree.score, 0
    ) / trees.length,
  };
}

export const distance = (a, b) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

export const neighbors = k => records.map(row => ({
  row,
  distance: distance(row, query),
})).sort((a, b) => a.distance - b.distance).slice(0, k);

export const supports = [
  records[2], records[4], records[5], records[8],
];

export const rbf = (a, b) =>
  Math.exp(-0.8 * distance(a, b) ** 2);

/** Illustrative kernel decision function, not a fitted SVM. */
export const kernelScore = point => supports.reduce(
  (sum, row) => sum + (row[2] ? 1 : -1) * rbf(row, point),
  0
);
