/**
 * Green Team Asset Tracker — Apps Script Backend (v1.1)
 * Adds: edit tracking (modified_by, modified_at) + ChangeLog audit tab.
 */

// ============================================================
// CONFIG
// ============================================================
const SHEET_ID  = 'PASTE_YOUR_SHEET_ID_HERE';
const FOLDER_ID = 'PASTE_YOUR_FOLDER_ID_HERE';
const SHEET_TAB = '';        // leave blank to use first tab
const APP_PASSWORD = '';     // leave '' for no password

const LOG_SHEET_NAME = 'ChangeLog';
const HEADERS     = ['asset_id', 'brand', 'description', 'model', 'serial', 'tagged', 'photos', 'modified_by', 'modified_at', 'status'];
const LOG_HEADERS = ['timestamp', 'user', 'action', 'asset_id', 'details'];
const VALID_STATUSES = ['active', 'retired', 'lost'];

function normalizeStatus(s) {
  const v = String(s || '').toLowerCase().trim();
  return VALID_STATUSES.indexOf(v) >= 0 ? v : 'active';
}

// ============================================================
// ROUTER
// ============================================================
function doGet(e)  { return handle(e, 'GET'); }
function doPost(e) { return handle(e, 'POST'); }

function handle(e, method) {
  try {
    let params = {};
    if (method === 'POST' && e.postData && e.postData.contents) {
      params = JSON.parse(e.postData.contents);
    } else if (e.parameter) {
      params = e.parameter;
    }
    const action = params.action || 'list';

    if (APP_PASSWORD && action !== 'ping') {
      if (params.password !== APP_PASSWORD) return out({ ok: false, error: 'Unauthorized' });
    }

    switch (action) {
      case 'ping':        return out({ ok: true, hasPassword: !!APP_PASSWORD, version: '1.2' });
      case 'list':        return out(listAssets());
      case 'add':         return out(addAsset(params));
      case 'update':      return out(updateAsset(params));
      case 'delete':      return out(deleteAsset(params));
      case 'uploadPhoto': return out(uploadPhoto(params));
      case 'deletePhoto': return out(deletePhoto(params));
      case 'history':     return out(getHistory(params));
      default:            return out({ ok: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// SHEET HELPERS
// ============================================================
function getSheet() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  if (SHEET_TAB) return ss.getSheetByName(SHEET_TAB);
  return ss.getSheets()[0];
}

function ensureHeaders(sheet) {
  const lastCol = sheet.getLastColumn();
  const lastRow = sheet.getLastRow();
  if (lastRow === 0 || lastCol === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    return;
  }
  // Append any missing columns at the end (preserves user's existing headers)
  const existing = sheet.getRange(1, 1, 1, Math.max(lastCol, HEADERS.length)).getValues()[0];
  let dirty = false;
  for (let i = 0; i < HEADERS.length; i++) {
    if (!existing[i]) { existing[i] = HEADERS[i]; dirty = true; }
  }
  if (dirty) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([existing.slice(0, HEADERS.length)]);
  }
}

function getLogSheet() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sheet = ss.getSheetByName(LOG_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(LOG_SHEET_NAME);
    sheet.getRange(1, 1, 1, LOG_HEADERS.length).setValues([LOG_HEADERS]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function logChange(action, assetId, user, details) {
  try {
    const sheet = getLogSheet();
    sheet.appendRow([new Date(), user || '(unknown)', action, assetId, details || '']);
  } catch (e) { /* non-fatal */ }
}

function findRowByAssetId(sheet, assetId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(assetId).trim()) return i + 2;
  }
  return -1;
}

function parsePhotos(s) {
  if (!s) return [];
  const str = String(s);
  try {
    const arr = JSON.parse(str);
    if (Array.isArray(arr)) return arr;
  } catch (e) {
    return str.split(',').filter(Boolean).map(id => ({ id: id.trim(), name: '' }));
  }
  return [];
}

function stringifyPhotos(arr) {
  if (!arr || !arr.length) return '';
  return JSON.stringify(arr);
}

function isoDate(v) {
  if (!v) return '';
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

// ============================================================
// LIST
// ============================================================
function listAssets() {
  const sheet = getSheet();
  ensureHeaders(sheet);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { ok: true, assets: [] };
  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const assets = [];
  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    assets.push({
      asset_id:    String(r[0]).trim(),
      brand:       String(r[1] || ''),
      description: String(r[2] || ''),
      model:       String(r[3] || ''),
      serial:      String(r[4] || ''),
      tagged:      String(r[5] || 'Y').toUpperCase(),
      photos:      parsePhotos(r[6]),
      modified_by: String(r[7] || ''),
      modified_at: isoDate(r[8]),
      status:      normalizeStatus(r[9]),
      _row: i + 2
    });
  }
  return { ok: true, assets: assets };
}

// ============================================================
// CRUD
// ============================================================
function addAsset(p) {
  const sheet = getSheet();
  ensureHeaders(sheet);
  const id = String(p.asset_id || '').trim();
  const user = String(p.user || '').trim();
  if (!id) return { ok: false, error: 'asset_id required' };
  if (findRowByAssetId(sheet, id) > 0) return { ok: false, error: 'Asset ID already exists' };

  const now = new Date();
  sheet.appendRow([
    id, p.brand || '', p.description || '', p.model || '', p.serial || '',
    (p.tagged || 'Y').toUpperCase(),
    stringifyPhotos(p.photos || []),
    user, now,
    normalizeStatus(p.status)
  ]);
  logChange('added', id, user, '');
  return { ok: true };
}

function updateAsset(p) {
  const sheet = getSheet();
  const id = String(p.asset_id || '').trim();
  const user = String(p.user || '').trim();
  const row = findRowByAssetId(sheet, id);
  if (row < 0) return { ok: false, error: 'Asset not found' };

  // Compute a small diff for the log (compare incoming vs existing)
  const existing = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  const incoming = [
    id, p.brand || '', p.description || '', p.model || '', p.serial || '',
    (p.tagged || 'Y').toUpperCase(),
    stringifyPhotos(p.photos || []),
    user, new Date(),
    normalizeStatus(p.status)
  ];
  // [columnIndex, fieldName] for comparison (skips modified_by/modified_at)
  const compareFields = [
    [0, 'asset_id'], [1, 'brand'], [2, 'description'], [3, 'model'],
    [4, 'serial'], [5, 'tagged'], [6, 'photos'], [9, 'status']
  ];
  const changedFields = [];
  for (const cf of compareFields) {
    const idx = cf[0], name = cf[1];
    const a = name === 'status' ? normalizeStatus(existing[idx]) : String(existing[idx] || '');
    const b = String(incoming[idx] || '');
    if (a !== b) {
      if (name === 'photos') {
        const oldCount = parsePhotos(existing[idx]).length;
        const newCount = parsePhotos(incoming[idx]).length;
        changedFields.push('photos (' + oldCount + '→' + newCount + ')');
      } else if (name === 'status') {
        changedFields.push('status (' + a + '→' + b + ')');
      } else {
        changedFields.push(name);
      }
    }
  }

  sheet.getRange(row, 1, 1, HEADERS.length).setValues([incoming]);

  if (changedFields.length) {
    logChange('edited', id, user, 'changed: ' + changedFields.join(', '));
  }
  return { ok: true };
}

function deleteAsset(p) {
  const sheet = getSheet();
  const id = String(p.asset_id || '').trim();
  const user = String(p.user || '').trim();
  const row = findRowByAssetId(sheet, id);
  if (row < 0) return { ok: false, error: 'Asset not found' };

  // Snapshot for log + photo cleanup
  const rowVals = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  const photos = parsePhotos(rowVals[6]);
  for (let i = 0; i < photos.length; i++) {
    try { DriveApp.getFileById(photos[i].id).setTrashed(true); } catch (e) { /* ignore */ }
  }

  sheet.deleteRow(row);
  logChange('deleted', id, user, rowVals[2] ? 'was: ' + rowVals[2] : '');
  return { ok: true };
}

// ============================================================
// HISTORY
// ============================================================
function getHistory(p) {
  const limit = Math.min(parseInt(p.limit, 10) || 200, 1000);
  const sheet = getLogSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { ok: true, entries: [] };
  const start = Math.max(2, lastRow - limit + 1);
  const count = lastRow - start + 1;
  const values = sheet.getRange(start, 1, count, LOG_HEADERS.length).getValues();
  const entries = values.map(r => ({
    timestamp: isoDate(r[0]),
    user:      String(r[1] || ''),
    action:    String(r[2] || ''),
    asset_id:  String(r[3] || ''),
    details:   String(r[4] || '')
  })).reverse(); // newest first
  return { ok: true, entries: entries };
}

// ============================================================
// PHOTOS
// ============================================================
function uploadPhoto(p) {
  if (!p.data) return { ok: false, error: 'No image data' };
  if (!p.asset_id) return { ok: false, error: 'asset_id required' };

  let b64 = String(p.data);
  const comma = b64.indexOf(',');
  if (b64.indexOf('data:') === 0 && comma > 0) b64 = b64.substring(comma + 1);

  const bytes = Utilities.base64Decode(b64);
  const mime = p.mime || 'image/jpeg';
  const ext = mime.indexOf('png') >= 0 ? 'png' : 'jpg';
  const filename = (p.asset_id + '_' + new Date().getTime() + '.' + ext);
  const blob = Utilities.newBlob(bytes, mime, filename);

  const folder = DriveApp.getFolderById(FOLDER_ID);
  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) { /* workspace block — non-fatal */ }

  return { ok: true, id: file.getId(), name: file.getName() };
}

function deletePhoto(p) {
  if (!p.id) return { ok: false, error: 'photo id required' };
  try {
    DriveApp.getFileById(p.id).setTrashed(true);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
