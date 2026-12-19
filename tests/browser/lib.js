// Shared paths for the browser tests.
// APP:   the app, served from the repo root (see README.md in this folder).
// DATA:  test profiles. Real household data lives here and is git-ignored: never commit it.
// SHOTS: screenshots and scratch files, outside the repo.
const path = require('path'), fs = require('fs'), os = require('os');
const APP = process.env.HB_URL || 'http://localhost:8765/index.html';
const DATA = process.env.HB_DATA || path.join(__dirname, 'data');
const SHOTS = process.env.HB_SHOTS || path.join(os.tmpdir(), 'homebudget-shots');
fs.mkdirSync(SHOTS, { recursive: true });
// stop with a clear message when a test needs a profile that isn't there
function need(...files) { const miss = files.filter(f => !fs.existsSync(path.join(DATA, f))); if (miss.length) { console.log('SKIPPED: missing ' + miss.join(', ') + ' in ' + DATA + ' (see tests/browser/README.md)'); process.exit(0); } }
module.exports = { APP, DATA, SHOTS, need };
