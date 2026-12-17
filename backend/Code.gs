/**
 * Shared scores + family questions for the game (Google Apps Script web app).
 * Setup: paste into a new Apps Script project, set SECRET, Deploy > New deployment >
 * Web app, Execute as: Me, Who has access: Anyone. The data lives in a Google Sheet
 * that the script creates in your Drive on first use.
 */
var SECRET = 'PUT-SECRET-HERE';
var H = {
  scores: ['id', 'p', 'g', 'pts', 'max', 'm', 'd', 'shared', 'ts'],
  questions: ['id', 'q', 'opts', 'ok', 'hint', 'reveal', 'kid', 'by', 'd', 'ts']
};

function ss_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SS');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.create('Family game data');
  props.setProperty('SS', ss.getId());
  return ss;
}
function sheet_(name) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(H[name]); }
  return sh;
}
function rows_(name) {
  var v = sheet_(name).getDataRange().getValues();
  var head = v.shift();
  return v.map(function (r) { var o = {}; head.forEach(function (h, i) { o[h] = r[i]; }); return o; });
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet(e) {
  if (!e || !e.parameter || e.parameter.k !== SECRET) return out_({ error: 'auth' });
  return out_({ scores: rows_('scores'), questions: rows_('questions') });
}
function doPost(e) {
  var b = JSON.parse(e.postData.contents);
  if (b.k !== SECRET) return out_({ error: 'auth' });
  if (!H[b.a === 'score' ? 'scores' : b.a === 'question' ? 'questions' : 'x']) return out_({ error: 'bad action' });
  var name = b.a === 'score' ? 'scores' : 'questions';
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = sheet_(name);
    var ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(function (r) { return String(r[0]); });
    if (ids.indexOf(String(b.d.id)) < 0) {
      b.d.ts = new Date().toISOString();
      sh.appendRow(H[name].map(function (h) { var v = b.d[h]; return v === undefined ? '' : (typeof v === 'object' ? JSON.stringify(v) : v); }));
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}
/** Run once from the editor to create the sheet and grant permissions. */
function setup() { sheet_('scores'); sheet_('questions'); }
