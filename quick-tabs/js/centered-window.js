'use strict';

/**
 * Geometry for opening the Quick Tabs popup page in a centered
 * floating window (chrome.windows.create, type "popup").
 *
 * Pure functions, loadable in Node for unit tests and in the MV3
 * service worker via importScripts.
 */
var CenteredWindow = (function() {
  var DEFAULT_WIDTH = 640;
  var DEFAULT_HEIGHT = 520;
  /* a little above the middle of the host window */
  var VERTICAL_RATIO = 0.22;

  /**
   * Compute left/top/width/height for the floating window inside a host
   * window ({left, top, width, height}). Clamps to the host's size and
   * keeps the window on-screen.
   */
  function computeBounds(host, width, height) {
    width = Math.min(width || DEFAULT_WIDTH, host.width);
    height = Math.min(height || DEFAULT_HEIGHT, host.height);
    var left = Math.round(host.left + (host.width - width) / 2);
    var top = Math.round(host.top + (host.height - height) * VERTICAL_RATIO);
    return { left: Math.max(left, host.left), top: Math.max(top, host.top), width: width, height: height };
  }

  /**
   * Find an already-open centered Quick Tabs window among popup-type
   * windows (as returned by chrome.windows.getAll with populate: true),
   * by matching a tab URL. Stateless: no stored window id that a service
   * worker restart could lose. Returns the window or null.
   */
  function findPopupWindow(windows, popupUrl) {
    for (var i = 0; i < windows.length; i++) {
      var tabs = windows[i].tabs || [];
      for (var j = 0; j < tabs.length; j++) {
        if (tabs[j].url === popupUrl) {
          return windows[i];
        }
      }
    }
    return null;
  }

  /**
   * Does a keydown event match a shortcut as reported by
   * chrome.commands.getAll()? Those look like "Ctrl+Shift+K" on Windows and
   * Linux and like "\u21E7\u2318K" on macOS. Letters and digits only; matched by
   * event.code because Option changes event.key on macOS.
   */
  function matchesShortcut(e, shortcut) {
    if (!e || !shortcut) {
      return false;
    }
    var key = shortcut.slice(-1).toUpperCase();
    var mods = shortcut.slice(0, -1);
    if (!/^[A-Z0-9]$/.test(key) || !/^(?:(?:Ctrl|Alt|Shift|Command|MacCtrl)\+|[\u2303\u2325\u21E7\u2318]\+?)+$/.test(mods)) {
      return false;
    }
    return e.code === (/[0-9]/.test(key) ? 'Digit' : 'Key') + key &&
           !!e.ctrlKey === /Ctrl|\u2303/.test(mods) &&
           !!e.altKey === /Alt|\u2325/.test(mods) &&
           !!e.shiftKey === /Shift|\u21E7/.test(mods) &&
           !!e.metaKey === /Command|\u2318/.test(mods);
  }

  return {
    DEFAULT_WIDTH: DEFAULT_WIDTH,
    DEFAULT_HEIGHT: DEFAULT_HEIGHT,
    VERTICAL_RATIO: VERTICAL_RATIO,
    computeBounds: computeBounds,
    findPopupWindow: findPopupWindow,
    matchesShortcut: matchesShortcut
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CenteredWindow;
}
