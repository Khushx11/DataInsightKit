const source = document.querySelector('#csv');
const status = document.querySelector('#profile-status');
const body = document.querySelector('#profile-data');
const demo = 'region,orders,revenue\nNorth,14,210\nSouth,9,145\nWest,,180\nNorth,14,210\nEast,20,285';
function parse(csv) {
  const rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (quoted) {
      if (ch === '"' && csv[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else cell += ch;
      continue;
    }
    if (ch === '"') {
      if (cell || closed) throw Error('A quote appeared inside an unquoted field.');
      quoted = true;
    } else if (ch === ',' || ch === '\n' || ch === '\r') {
      row.push(cell); cell = ''; closed = false;
      if (ch !== ',') {
        rows.push(row); row = [];
        if (ch === '\r' && csv[i + 1] === '\n') i++;
      }
    } else {
      if (closed) throw Error('Expected a separator after a quoted field.');
      cell += ch;
    }
  }
  if (quoted) throw Error('A quoted CSV field is unfinished.');
  if (cell || row.length || closed) rows.push([...row, cell]);
  return rows.filter(row => row.some(value => value.trim()));
}
function profile() {
  body.replaceChildren();
  try {
    if (source.value.length > 1000000) throw Error('Use a CSV under one million characters.');
    const [header, ...rows] = parse(source.value.replace(/^\uFEFF/, ''));
    if (!header || !rows.length) throw Error('Enter a header and at least one data row.');
    if (header.length > 100 || header.some(name => !name.trim()) || new Set(header.map(name => name.trim())).size !== header.length) throw Error('Use up to 100 unique, non-empty column names.');
    const invalid = rows.findIndex(row => row.length !== header.length);
    if (invalid >= 0) throw Error(`Data row ${invalid + 1} has a different number of columns.`);
    const duplicates = rows.length - new Set(rows.map(row => JSON.stringify(row))).size;
    status.textContent = `${rows.length} rows · ${header.length} columns · ${duplicates} repeated rows`;
    header.forEach((name, index) => {
      const values = rows.map(row => row[index].trim()).filter(Boolean);
      const numeric = values.map(Number);
      const extrema = numeric.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity]);
      const range = numeric.length && numeric.every(Number.isFinite) ? extrema.join(' to ') : '—';
      const tr = body.insertRow();
      for (const item of [name, rows.length - values.length, new Set(values).size, range]) tr.insertCell().textContent = item;
    });
  } catch (error) {
    status.textContent = error.message;
  }
}
document.querySelector('#load-example').addEventListener('click', () => { source.value = demo; profile(); });
document.querySelector('#run-profile').addEventListener('click', profile);
