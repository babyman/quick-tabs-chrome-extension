'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const CenteredWindow = require('../quick-tabs/js/centered-window.js');

const HOST = { left: 100, top: 50, width: 1440, height: 900 };

test('centers horizontally inside the host window', () => {
  const b = CenteredWindow.computeBounds(HOST, 640, 520);
  assert.equal(b.left, 100 + (1440 - 640) / 2);
  assert.equal(b.width, 640);
  assert.equal(b.height, 520);
});

test('sits above the optical center', () => {
  const b = CenteredWindow.computeBounds(HOST, 640, 520);
  assert.equal(b.top, Math.round(50 + (900 - 520) * 0.22));
});

test('clamps to a host window smaller than the requested size', () => {
  const b = CenteredWindow.computeBounds({ left: 0, top: 0, width: 500, height: 400 }, 640, 520);
  assert.equal(b.width, 500);
  assert.equal(b.height, 400);
  assert.equal(b.left, 0);
  assert.equal(b.top, 0);
});

test('never places the window off-screen', () => {
  const b = CenteredWindow.computeBounds(HOST, 640, 520);
  assert.ok(b.left >= HOST.left);
  assert.ok(b.top >= HOST.top);
  assert.ok(b.left + b.width <= HOST.left + HOST.width);
  assert.ok(b.top + b.height <= HOST.top + HOST.height);
});

test('uses defaults when size is omitted', () => {
  const b = CenteredWindow.computeBounds(HOST);
  assert.equal(b.width, CenteredWindow.DEFAULT_WIDTH);
  assert.equal(b.height, CenteredWindow.DEFAULT_HEIGHT);
});

test('handles multi-monitor negative origins', () => {
  const b = CenteredWindow.computeBounds({ left: -1440, top: 0, width: 1440, height: 900 }, 640, 520);
  assert.equal(b.left, -1440 + (1440 - 640) / 2);
  assert.ok(b.left < 0);
});

/* --- toggle: same shortcut closes the floating window --- */

const POPUP_URL = 'chrome-extension://abc/popup.html?popup=true&windowed=true';

test('findPopupWindow finds the centered window by tab URL', () => {
  const wins = [
    { id: 1, tabs: [{ url: 'https://example.com' }] },
    { id: 2, tabs: [{ url: POPUP_URL }] },
  ];
  assert.equal(CenteredWindow.findPopupWindow(wins, POPUP_URL).id, 2);
});

test('findPopupWindow returns null when no centered window is open', () => {
  const wins = [
    { id: 1, tabs: [{ url: 'https://example.com' }] },
    { id: 2, tabs: [] },
    { id: 3 },
  ];
  assert.equal(CenteredWindow.findPopupWindow(wins, POPUP_URL), null);
});

test('findPopupWindow ignores the plain popup URL (action popup is not toggled)', () => {
  const wins = [{ id: 1, tabs: [{ url: 'chrome-extension://abc/popup.html?popup=true' }] }];
  assert.equal(CenteredWindow.findPopupWindow(wins, POPUP_URL), null);
});

const ev = (o) => ({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...o });

test('matchesShortcut reads the macOS format', () => {
  assert.equal(CenteredWindow.matchesShortcut(ev({ metaKey: true, code: 'KeyD' }), '\u2318D'), true);
  assert.equal(CenteredWindow.matchesShortcut(ev({ metaKey: true, shiftKey: true, code: 'KeyK' }), '\u21E7\u2318K'), true);
  assert.equal(CenteredWindow.matchesShortcut(ev({ altKey: true, key: '\u00A1', code: 'Digit1' }), '\u23251'), true);
});

test('matchesShortcut reads the Windows and Linux format', () => {
  assert.equal(CenteredWindow.matchesShortcut(ev({ ctrlKey: true, shiftKey: true, code: 'KeyK' }), 'Ctrl+Shift+K'), true);
  assert.equal(CenteredWindow.matchesShortcut(ev({ altKey: true, code: 'Digit5' }), 'Alt+5'), true);
});

test('matchesShortcut rejects missing and extra modifiers and other keys', () => {
  assert.equal(CenteredWindow.matchesShortcut(ev({ code: 'KeyD' }), '\u2318D'), false);
  assert.equal(CenteredWindow.matchesShortcut(ev({ metaKey: true, shiftKey: true, code: 'KeyD' }), '\u2318D'), false);
  assert.equal(CenteredWindow.matchesShortcut(ev({ ctrlKey: true, code: 'KeyE' }), 'Ctrl+D'), false);
});

test('matchesShortcut is false without a usable shortcut', () => {
  assert.equal(CenteredWindow.matchesShortcut(ev({ code: 'KeyD' }), ''), false);
  assert.equal(CenteredWindow.matchesShortcut(ev({ code: 'KeyD' }), undefined), false);
  assert.equal(CenteredWindow.matchesShortcut(ev({ ctrlKey: true, code: 'Space' }), 'Ctrl+Space'), false);
  assert.equal(CenteredWindow.matchesShortcut(null, 'Ctrl+D'), false);
});
