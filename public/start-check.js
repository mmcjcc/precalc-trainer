/*
 * If the app cannot start, the page would stay blank. This says so, and hands out the saved progress as text
 * (docs/progress/app-safety.md). It needs nothing of the app, and is written for old browsers: one of them may be the
 * reason. A file of its own, because the server allows no script inside the page. The app replaces what it writes.
 */
(function () {
  'use strict'
  var WAIT_MS = 20000
  var told = false
  var failed = false

  function empty() {
    var root = document.getElementById('root')
    return root && !root.firstChild ? root : null
  }

  /** What is stored, in the shape Import on the Progress page reads (src/store/rescue.ts does the same in the app). */
  function progressText() {
    var out = { app: 'math-science-trainer', schemaVersion: 1, exportedAt: new Date().toISOString() }
    var unreadable = {}
    var names = ['meta', 'settings', 'events', 'weekly', 'streak', 'rewards', 'studySets', 'satResults']
    for (var i = 0; i < names.length; i++) {
      var bad = window.localStorage.getItem('pct.bad.' + names[i])
      if (bad !== null) unreadable['pct.bad.' + names[i]] = bad
      var raw = window.localStorage.getItem('pct.' + names[i])
      if (raw === null) continue
      try {
        var value = JSON.parse(raw)
        if (names[i] !== 'meta') out[names[i]] = value
        else if (value && value.schemaVersion) out.schemaVersion = value.schemaVersion
      } catch (e) {
        unreadable['pct.' + names[i]] = raw
      }
    }
    if (Object.keys(unreadable).length > 0) out.unreadable = unreadable
    return JSON.stringify(out)
  }

  function add(parent, tag, text) {
    var el = document.createElement(tag)
    if (text) el.textContent = text
    parent.appendChild(el)
    return el
  }

  function tell() {
    var root = empty()
    if (told || !root) return
    told = true
    var box = add(root, 'div')
    box.setAttribute('data-start-check', '')
    box.style.cssText = 'max-width:36rem;margin:0 auto;padding:1.5rem;font:16px/1.5 system-ui,sans-serif;color:#2F3C7E'
    var words = add(box, 'div')
    words.setAttribute('role', 'alert')
    add(words, 'h1', failed ? 'The app could not start' : 'The app is taking long to start').style.cssText = 'font-size:1.5rem;font-weight:600;margin:0 0 .75rem'
    add(words, 'p', 'Your work is saved on this device. Check the connection, then reload the page.')
    var style = 'min-height:44px;margin:1rem .5rem 0 0;padding:0 1rem;font:inherit;font-weight:600;border-radius:12px;border:1px solid #2F3C7E;'
    var reload = add(box, 'button', 'Reload')
    reload.type = 'button'
    reload.style.cssText = style + 'background:#2F3C7E;color:#fff'
    reload.onclick = function () {
      window.location.reload()
    }
    var copy = add(box, 'button', 'Show my progress as text')
    copy.type = 'button'
    copy.style.cssText = style + 'background:#fff;color:#2F3C7E'
    copy.onclick = function () {
      copy.disabled = true
      var text
      try {
        text = progressText()
      } catch (e) {
        add(box, 'p', 'This browser does not let the page read what is saved.')
        return
      }
      add(box, 'p', 'Copy this into a note to keep it. Import on the Progress page can read it.')
      var area = add(box, 'textarea')
      area.readOnly = true
      area.rows = 6
      area.setAttribute('aria-label', 'Your progress as text')
      area.style.cssText = 'width:100%;font:12px monospace'
      area.value = text
      area.focus()
      area.select()
    }
  }

  // With `true` it also hears a script that did not load. A font or an icon that fails is nothing.
  window.addEventListener(
    'error',
    function (e) {
      var from = e.target
      if (from && from.tagName && from.tagName !== 'SCRIPT') return
      if (from && from.src && /config\.js/.test(from.src)) return
      failed = true
      // The app may still draw its own error screen.
      setTimeout(tell, 1000)
    },
    true
  )
  window.addEventListener('unhandledrejection', function () {
    failed = true
    setTimeout(tell, 1000)
  })
  setTimeout(tell, WAIT_MS)
})()
