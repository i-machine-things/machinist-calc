'use strict';

/*
 * UI wiring for the calculator suite. Plain DOM + event listeners — no
 * framework, no bundler. Depends on calc-core.js having already attached
 * window.MC.calc.
 */

(function () {
  var calc = window.MC.calc;

  function $(id) { return document.getElementById(id); }

  function fillSelect(select, items) {
    items.forEach(function (item, i) {
      var opt = document.createElement('option');
      opt.value = i;
      opt.textContent = item.name;
      select.appendChild(opt);
    });
  }

  function setupNav() {
    var buttons = document.querySelectorAll('.nav-btn');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
        $(btn.dataset.panel).classList.add('active');
      });
    });
  }

  function setupTabs() {
    document.querySelectorAll('.tabs').forEach(function (tabGroup) {
      var btns = tabGroup.querySelectorAll('.tab-btn');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          btns.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          var section = tabGroup.closest('section');
          section.querySelectorAll(':scope > .tab-panel').forEach(function (p) { p.classList.remove('active'); });
          $(btn.dataset.tab).classList.add('active');
        });
      });
    });
  }

  // ------------------------------------------------------------------
  // Settings
  // ------------------------------------------------------------------
  var DEFAULT_TAB_STORAGE_KEY = 'mc-default-tab';

  /** Every nav button that's a real panel choice -- excludes the hidden Break Room easter egg's entry. */
  function visibleNavButtons() {
    return Array.prototype.filter.call(document.querySelectorAll('.nav-btn'), function (btn) {
      return !btn.closest('li').hidden;
    });
  }

  /** Populates the Default Tab dropdown and persists a choice to localStorage on change. */
  function setupSettings() {
    var select = $('settings-default-tab');
    var buttons = visibleNavButtons();
    buttons.forEach(function (btn) {
      var opt = document.createElement('option');
      opt.value = btn.dataset.panel;
      opt.textContent = btn.textContent;
      select.appendChild(opt);
    });
    var saved = localStorage.getItem(DEFAULT_TAB_STORAGE_KEY);
    if (saved && buttons.some(function (btn) { return btn.dataset.panel === saved; })) {
      select.value = saved;
    }
    select.addEventListener('input', function () {
      localStorage.setItem(DEFAULT_TAB_STORAGE_KEY, select.value);
    });
  }

  /**
   * Switches to the saved default tab on launch, if any -- reuses the nav button's own click handler
   * (set up by setupNav, which must run first) rather than duplicating its active-class bookkeeping.
   * No-op if nothing's saved yet (first run) or the saved panel no longer exists/is hidden.
   */
  function applyDefaultTab() {
    var saved = localStorage.getItem(DEFAULT_TAB_STORAGE_KEY);
    if (!saved) return;
    var btn = visibleNavButtons().filter(function (b) { return b.dataset.panel === saved; })[0];
    if (btn) btn.click();
  }

  // ------------------------------------------------------------------
  // Unit Converter
  // ------------------------------------------------------------------
  function setupUnitConverter() {
    var value = $('uc-value'), from = $('uc-from'), to = $('uc-to'), result = $('uc-result');
    function recalc() {
      var v = parseFloat(value.value);
      if (isNaN(v)) { result.textContent = '—'; return; }
      var r = calc.convertLength(v, from.value, to.value);
      result.textContent = calc.round(r, 6) + ' ' + to.value;
    }
    [value, from, to].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();

    var sfm = $('uc-sfm'), smm = $('uc-smm');
    sfm.addEventListener('input', function () {
      var v = parseFloat(sfm.value);
      if (!isNaN(v)) smm.value = calc.sfmToSmm(v);
    });
    smm.addEventListener('input', function () {
      var v = parseFloat(smm.value);
      if (!isNaN(v)) sfm.value = calc.smmToSfm(v);
    });
  }

  // ------------------------------------------------------------------
  // Tap Drills
  // ------------------------------------------------------------------
  function setupTapDrillImperial() {
    var preset = $('td-imp-preset'), major = $('td-imp-major'), tpi = $('td-imp-tpi'),
      pct = $('td-imp-pct'), pctOut = $('td-imp-pct-out'), result = $('td-imp-result'), nearest = $('td-imp-nearest');
    fillSelect(preset, calc.unifiedThreadSizes);
    preset.addEventListener('change', function () {
      if (preset.value === '') return;
      var t = calc.unifiedThreadSizes[+preset.value];
      major.value = t.majorDia; tpi.value = t.tpi;
      recalc();
    });
    function recalc() {
      pctOut.textContent = pct.value;
      var m = parseFloat(major.value), t = parseFloat(tpi.value), p = parseFloat(pct.value);
      if (isNaN(m) || isNaN(t) || t <= 0) { result.textContent = '—'; nearest.textContent = '—'; return; }
      var r = calc.tapDrillImperial({ majorDia: m, tpi: t, percentThread: p });
      result.textContent = r.drillDecimal.toFixed(4) + '"';
      nearest.textContent = 'Nearest standard drill: ' + r.nearestDrill.name + ' (' + r.nearestDrill.decimal.toFixed(4) + '")';
    }
    [major, tpi, pct].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();
  }

  function setupTapDrillMetric() {
    var preset = $('td-met-preset'), major = $('td-met-major'), pitch = $('td-met-pitch'),
      pct = $('td-met-pct'), pctOut = $('td-met-pct-out'), result = $('td-met-result'), nearest = $('td-met-nearest');
    fillSelect(preset, calc.metricThreadSizes);
    preset.addEventListener('change', function () {
      if (preset.value === '') return;
      var t = calc.metricThreadSizes[+preset.value];
      major.value = t.majorDia; pitch.value = t.pitch;
      recalc();
    });
    function recalc() {
      pctOut.textContent = pct.value;
      var m = parseFloat(major.value), p = parseFloat(pitch.value), pc = parseFloat(pct.value);
      if (isNaN(m) || isNaN(p) || p <= 0) { result.textContent = '—'; nearest.textContent = '—'; return; }
      var r = calc.tapDrillMetric({ majorDia: m, pitch: p, percentThread: pc });
      result.textContent = r.drillMm.toFixed(3) + ' mm';
      nearest.textContent = 'Nearest standard drill: ' + r.nearestDrill.name + ' (' +
        r.nearestDrill.decimal.toFixed(4) + '" / ' + (r.nearestDrill.decimal * 25.4).toFixed(3) + ' mm)';
    }
    [major, pitch, pct].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();
  }

  // ------------------------------------------------------------------
  // Thread Calculator
  // ------------------------------------------------------------------
  /** Find the calc.unifiedThreadSizes entry exactly matching a major dia / TPI pair, or null. */
  function findUnifiedSizeName(majorDia, tpi) {
    for (var i = 0; i < calc.unifiedThreadSizes.length; i++) {
      var s = calc.unifiedThreadSizes[i];
      if (Math.abs(s.majorDia - majorDia) < 1e-6 && s.tpi === tpi) return s.name;
    }
    return null;
  }

  function unifiedToleranceRows(t) {
    var head = '<tr class="subhead"><th colspan="2">Class ' + t.class + ' (' + (t.external ? 'external' : 'internal') + ')</th></tr>';
    if (t.external) {
      return head +
        '<tr><th>Allowance</th><td class="num">' + t.allowance.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Major Dia</th><td class="num">' + t.majorMin.toFixed(4) + ' – ' + t.majorMax.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Pitch Dia</th><td class="num">' + t.pdMin.toFixed(4) + ' – ' + t.pdMax.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Minor Dia (ref, max)</th><td class="num">' + t.minorMax.toFixed(4) + ' in</td></tr>';
    }
    return head +
      '<tr><th>Major Dia (min)</th><td class="num">' + t.majorMin.toFixed(4) + ' in</td></tr>' +
      '<tr><th>Pitch Dia</th><td class="num">' + t.pdMin.toFixed(4) + ' – ' + t.pdMax.toFixed(4) + ' in</td></tr>' +
      '<tr><th>Minor Dia</th><td class="num">' + t.minorMin.toFixed(4) + ' – ' + t.minorMax.toFixed(4) + ' in</td></tr>';
  }

  function setupThreadUnified() {
    var preset = $('th-uni-preset'), major = $('th-uni-major'), tpi = $('th-uni-tpi'), out = $('th-uni-result');
    var classSelect = $('th-uni-class'), tolHint = $('th-uni-tol-hint');
    var wireIn = $('th-uni-wire'), wireHint = $('th-uni-wire-hint'), wireOut = $('th-uni-wire-result');
    fillSelect(preset, calc.unifiedThreadSizes);
    preset.addEventListener('change', function () {
      if (preset.value === '') return;
      var t = calc.unifiedThreadSizes[+preset.value];
      major.value = t.majorDia; tpi.value = t.tpi;
      recalc();
    });

    function refreshToleranceClasses(sizeName) {
      var prevValue = classSelect.value;
      classSelect.innerHTML = '<option value="">None (basic profile only)</option>';
      var classes = sizeName ? calc.unifiedThreadToleranceClasses(sizeName) : [];
      classes.forEach(function (c) {
        var opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c + (c.charAt(1) === 'A' ? ' (external)' : ' (internal)');
        classSelect.appendChild(opt);
      });
      classSelect.disabled = classes.length === 0;
      classSelect.value = classes.indexOf(prevValue) !== -1 ? prevValue : '';
    }

    var currentTol = null, currentBasicPD = null;
    function recalcWire() {
      var w = parseFloat(wireIn.value);
      if (currentBasicPD == null) {
        wireHint.textContent = 'Enter a valid major diameter and TPI above.';
        wireOut.innerHTML = '';
        return;
      }
      if (isNaN(w) || w <= 0) { wireHint.textContent = ''; wireOut.innerHTML = ''; return; }
      var t = parseFloat(tpi.value);
      if (currentTol && currentTol.external) {
        var m = calc.unifiedMeasurementOverWires(currentTol.pdMax, currentTol.pdMin, t, w);
        wireHint.textContent = '';
        wireOut.innerHTML = '<table><tr><th>Measurement Over Wires</th><td class="num">' +
          m.min.toFixed(4) + ' – ' + m.max.toFixed(4) + ' in</td></tr></table>';
      } else {
        var basic = calc.unifiedMeasurementOverWires(currentBasicPD, currentBasicPD, t, w);
        wireHint.textContent = 'No external tolerance class selected (or none available for this size) — showing the theoretical value at the basic pitch diameter, not a toleranced range.';
        wireOut.innerHTML = '<table><tr><th>Measurement Over Wires (basic PD)</th><td class="num">' +
          basic.max.toFixed(4) + ' in</td></tr></table>';
      }
    }

    function recalc() {
      var m = parseFloat(major.value), t = parseFloat(tpi.value);
      if (isNaN(m) || isNaN(t) || t <= 0 || m <= 0) {
        out.innerHTML = ''; tolHint.textContent = ''; refreshToleranceClasses(null); currentTol = null; currentBasicPD = null; recalcWire();
        return;
      }
      var g = calc.unifiedThreadGeometry({ majorDia: m, tpi: t });
      currentBasicPD = g.external.pitchDia;
      var rows =
        '<tr><th>Pitch</th><td class="num">' + g.pitch.toFixed(5) + ' in</td></tr>' +
        '<tr><th>Thread Height (H)</th><td class="num">' + g.threadHeight.toFixed(5) + ' in</td></tr>' +
        '<tr><th>External Major Dia</th><td class="num">' + g.external.majorDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>External Pitch Dia</th><td class="num">' + g.external.pitchDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>External Minor Dia</th><td class="num">' + g.external.minorDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Internal Major Dia (min)</th><td class="num">' + g.internal.majorDiaMin.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Internal Pitch Dia</th><td class="num">' + g.internal.pitchDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Internal Minor Dia</th><td class="num">' + g.internal.minorDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Tensile Stress Area</th><td class="num">' + g.tensileStressArea.toFixed(5) + ' in²</td></tr>';

      var sizeName = findUnifiedSizeName(m, t);
      refreshToleranceClasses(sizeName);
      currentTol = null;
      if (!sizeName) {
        tolHint.textContent = 'Tolerance classes are only available for the standard/selected sizes above — pick one from "Common size", or enter a major diameter and TPI that match one exactly.';
      } else {
        tolHint.textContent = '';
        var cls = classSelect.value;
        if (cls) {
          var tol = calc.unifiedThreadTolerance(sizeName, cls);
          if (tol) { rows += unifiedToleranceRows(tol); currentTol = tol; }
        }
      }
      out.innerHTML = '<table>' + rows + '</table>';
      recalcWire();
    }
    [major, tpi].forEach(function (el) { el.addEventListener('input', recalc); });
    classSelect.addEventListener('change', recalc);
    wireIn.addEventListener('input', recalcWire);
    recalc();
  }

  function metricToleranceRows(t) {
    var head = '<tr class="subhead"><th colspan="2">Class ' + t.class + ' (' + (t.external ? 'external' : 'internal') + ')</th></tr>';
    if (t.external) {
      return head +
        '<tr><th>Allowance</th><td class="num">' + t.allowance.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Major Dia</th><td class="num">' + t.majorMin.toFixed(3) + ' – ' + t.majorMax.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Pitch Dia</th><td class="num">' + t.pdMin.toFixed(3) + ' – ' + t.pdMax.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Minor Dia</th><td class="num">' + t.minorMin.toFixed(3) + ' – ' + t.minorMax.toFixed(3) + ' mm</td></tr>';
    }
    return head +
      '<tr><th>Major Dia (min)</th><td class="num">' + t.majorMin.toFixed(3) + ' mm</td></tr>' +
      '<tr><th>Pitch Dia</th><td class="num">' + t.pdMin.toFixed(3) + ' – ' + t.pdMax.toFixed(3) + ' mm</td></tr>' +
      '<tr><th>Minor Dia</th><td class="num">' + t.minorMin.toFixed(3) + ' – ' + t.minorMax.toFixed(3) + ' mm</td></tr>';
  }

  function setupThreadMetric() {
    var preset = $('th-met-preset'), major = $('th-met-major'), pitch = $('th-met-pitch'), out = $('th-met-result');
    var classSelect = $('th-met-class'), tolHint = $('th-met-tol-hint');
    var wireIn = $('th-met-wire'), wireHint = $('th-met-wire-hint'), wireOut = $('th-met-wire-result');
    fillSelect(preset, calc.metricThreadSizes);
    preset.addEventListener('change', function () {
      if (preset.value === '') return;
      var t = calc.metricThreadSizes[+preset.value];
      major.value = t.majorDia; pitch.value = t.pitch;
      recalc();
    });

    var currentTol = null, currentBasicPD = null;
    function recalcWire() {
      var w = parseFloat(wireIn.value);
      if (currentBasicPD == null) {
        wireHint.textContent = 'Enter a valid major diameter and pitch above.';
        wireOut.innerHTML = '';
        return;
      }
      if (isNaN(w) || w <= 0) { wireHint.textContent = ''; wireOut.innerHTML = ''; return; }
      var p = parseFloat(pitch.value);
      if (currentTol && currentTol.external) {
        var m = calc.metricMeasurementOverWires(currentTol.pdMax, currentTol.pdMin, p, w);
        wireHint.textContent = '';
        wireOut.innerHTML = '<table><tr><th>Measurement Over Wires</th><td class="num">' +
          m.min.toFixed(3) + ' – ' + m.max.toFixed(3) + ' mm</td></tr></table>';
      } else {
        var basic = calc.metricMeasurementOverWires(currentBasicPD, currentBasicPD, p, w);
        wireHint.textContent = 'No external tolerance class selected (or none available for this size) — showing the theoretical value at the basic pitch diameter, not a toleranced range.';
        wireOut.innerHTML = '<table><tr><th>Measurement Over Wires (basic PD)</th><td class="num">' +
          basic.max.toFixed(3) + ' mm</td></tr></table>';
      }
    }

    function recalc() {
      var m = parseFloat(major.value), p = parseFloat(pitch.value);
      if (isNaN(m) || isNaN(p) || p <= 0 || m <= 0) { out.innerHTML = ''; tolHint.textContent = ''; currentTol = null; currentBasicPD = null; recalcWire(); return; }
      var g = calc.metricThreadGeometry({ majorDia: m, pitch: p });
      currentBasicPD = g.external.pitchDia;
      var rows =
        '<tr><th>Pitch</th><td class="num">' + g.pitch.toFixed(4) + ' mm</td></tr>' +
        '<tr><th>Thread Height (H)</th><td class="num">' + g.threadHeight.toFixed(4) + ' mm</td></tr>' +
        '<tr><th>External Major Dia (d)</th><td class="num">' + g.external.majorDia.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>External Pitch Dia (d2)</th><td class="num">' + g.external.pitchDia.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>External Minor Dia (d3)</th><td class="num">' + g.external.minorDia.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Internal Major Dia (D)</th><td class="num">' + g.internal.majorDia.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Internal Pitch Dia (D2)</th><td class="num">' + g.internal.pitchDia.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Internal Minor Dia (D1)</th><td class="num">' + g.internal.minorDia.toFixed(3) + ' mm</td></tr>' +
        '<tr><th>Tensile Stress Area</th><td class="num">' + g.tensileStressArea.toFixed(3) + ' mm²</td></tr>';

      var cls = classSelect.value;
      currentTol = null;
      if (!cls) {
        tolHint.textContent = '';
      } else {
        var tol = calc.metricThreadTolerance(m, p, cls);
        if (tol) {
          tolHint.textContent = '';
          rows += metricToleranceRows(tol);
          currentTol = tol;
        } else {
          tolHint.textContent = 'No tolerance data for this diameter/pitch combination (outside the tabulated 1.5-355mm diameter / 0.2-6mm pitch range).';
        }
      }
      out.innerHTML = '<table>' + rows + '</table>';
      recalcWire();
    }
    [major, pitch].forEach(function (el) { el.addEventListener('input', recalc); });
    classSelect.addEventListener('change', recalc);
    wireIn.addEventListener('input', recalcWire);
    recalc();
  }

  function acmeToleranceRows(t) {
    var head = '<tr class="subhead"><th colspan="2">Class ' + t.class + ' (' + (t.external ? 'external' : 'internal') + ')</th></tr>';
    if (t.external) {
      return head +
        '<tr><th>Major Dia</th><td class="num">' + t.majorMin.toFixed(4) + ' – ' + t.majorMax.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Pitch Dia</th><td class="num">' + t.pdMin.toFixed(4) + ' – ' + t.pdMax.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Minor Dia</th><td class="num">' + t.minorMin.toFixed(4) + ' – ' + t.minorMax.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Tensile Stress Area</th><td class="num">' + t.stressArea.toFixed(5) + ' in²</td></tr>';
    }
    return head +
      '<tr><th>Major Dia</th><td class="num">' + t.majorMin.toFixed(4) + ' – ' + t.majorMax.toFixed(4) + ' in</td></tr>' +
      '<tr><th>Pitch Dia</th><td class="num">' + t.pdMin.toFixed(4) + ' – ' + t.pdMax.toFixed(4) + ' in</td></tr>' +
      '<tr><th>Minor Dia</th><td class="num">' + t.minorMin.toFixed(4) + ' – ' + t.minorMax.toFixed(4) + ' in</td></tr>';
  }

  function setupThreadAcme() {
    var preset = $('th-acme-preset'), major = $('th-acme-major'), tpi = $('th-acme-tpi'), out = $('th-acme-result');
    var classSelect = $('th-acme-class'), tolHint = $('th-acme-tol-hint');
    var wireIn = $('th-acme-wire'), wireHint = $('th-acme-wire-hint'), wireOut = $('th-acme-wire-result');
    fillSelect(preset, calc.acmeThreadSizes);
    preset.addEventListener('change', function () {
      if (preset.value === '') return;
      var t = calc.acmeThreadSizes[+preset.value];
      major.value = t.majorDia; tpi.value = t.tpi;
      recalc();
    });

    // Wire measurement only needs *a* pitch diameter (max/min if toleranced, otherwise the
    // basic/theoretical one) plus a wire diameter -- it doesn't itself depend on tolerance-class
    // data, so it shouldn't be blocked just because a size falls outside the tolerance tables'
    // range (e.g. ACME above 5in) or no class is selected.
    var currentTol = null, currentBasicPD = null;
    function recalcWire() {
      var w = parseFloat(wireIn.value);
      if (currentBasicPD == null) {
        wireHint.textContent = 'Enter a valid major diameter and TPI above.';
        wireOut.innerHTML = '';
        return;
      }
      if (isNaN(w) || w <= 0) { wireHint.textContent = ''; wireOut.innerHTML = ''; return; }
      var t = parseFloat(tpi.value);
      if (currentTol && currentTol.external) {
        var m = calc.acmeMeasurementOverWires(currentTol.pdMax, currentTol.pdMin, 1 / t, w);
        wireHint.textContent = '';
        wireOut.innerHTML = '<table><tr><th>Measurement Over Wires</th><td class="num">' +
          m.min.toFixed(4) + ' – ' + m.max.toFixed(4) + ' in</td></tr></table>';
      } else {
        var basic = calc.acmeMeasurementOverWires(currentBasicPD, currentBasicPD, 1 / t, w);
        wireHint.textContent = 'No external tolerance class selected (or none available for this size) — showing the theoretical value at the basic pitch diameter, not a toleranced range.';
        wireOut.innerHTML = '<table><tr><th>Measurement Over Wires (basic PD)</th><td class="num">' +
          basic.max.toFixed(4) + ' in</td></tr></table>';
      }
    }

    function recalc() {
      var m = parseFloat(major.value), t = parseFloat(tpi.value);
      if (isNaN(m) || isNaN(t) || t <= 0 || m <= 0) {
        out.innerHTML = ''; tolHint.textContent = ''; currentTol = null; currentBasicPD = null; recalcWire();
        return;
      }
      var g = calc.acmeThreadGeometry({ majorDia: m, tpi: t });
      currentBasicPD = g.pitchDia;
      var rows =
        '<tr><th>Pitch</th><td class="num">' + g.pitch.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Thread Height</th><td class="num">' + g.threadHeight.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Basic Major Dia</th><td class="num">' + g.majorDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Basic Pitch Dia</th><td class="num">' + g.pitchDia.toFixed(4) + ' in</td></tr>' +
        '<tr><th>Basic Minor Dia</th><td class="num">' + g.minorDia.toFixed(4) + ' in</td></tr>';

      var cls = classSelect.value;
      currentTol = null;
      if (!cls) {
        tolHint.textContent = '';
      } else {
        var external = cls.indexOf('-ext') !== -1;
        var clsName = cls.replace('-ext', '').replace('-int', '');
        var tol = calc.acmeThreadTolerance(m, t, clsName, external);
        if (tol) {
          tolHint.textContent = '';
          rows += acmeToleranceRows(tol);
          currentTol = tol;
        } else {
          tolHint.textContent = 'No tolerance data for this diameter/pitch combination (outside the tabulated 0-5in diameter / 1-16 TPI range).';
        }
      }
      out.innerHTML = '<table>' + rows + '</table>';
      recalcWire();
    }
    [major, tpi].forEach(function (el) { el.addEventListener('input', recalc); });
    classSelect.addEventListener('change', recalc);
    wireIn.addEventListener('input', recalcWire);
    recalc();
  }

  // ------------------------------------------------------------------
  // Speeds & Feeds
  // ------------------------------------------------------------------
  function setupRecommendedSfm() {
    var material = $('sf-material'), tool = $('sf-tool'), out = $('sf-recommended');
    calc.recommendedSfm.forEach(function (row, i) {
      var opt = document.createElement('option');
      opt.value = i;
      opt.textContent = row.material;
      material.appendChild(opt);
    });
    function currentRange() {
      var row = calc.recommendedSfm[+material.value];
      return tool.value === 'carbide' ? row.carbide : row.hss;
    }
    // Fills the surface-speed fields with the recommended midpoint whenever
    // the material/tool selection changes — a starting point, not a lock;
    // the fields stay plain inputs the user can type over afterward.
    function recalc() {
      var range = currentRange();
      var smmMin = calc.sfmToSmm(range[0]), smmMax = calc.sfmToSmm(range[1]);
      out.textContent = range[0] + '–' + range[1] + ' SFM (' + smmMin + '–' + smmMax + ' m/min)';

      var mid = Math.round((range[0] + range[1]) / 2);
      var sfmInput = $('sf-imp-sfm'), smmInput = $('sf-met-smm');
      sfmInput.value = mid;
      sfmInput.dispatchEvent(new Event('input'));
      smmInput.value = calc.sfmToSmm(mid);
      smmInput.dispatchEvent(new Event('input'));
    }
    [material, tool].forEach(function (el) { el.addEventListener('change', recalc); });
    recalc();
  }

  /** Parses a field meant to be optional (0 "doesn't apply") -- blank or invalid reads as 0, not NaN. */
  function numberOrZero(value) {
    var n = parseFloat(value);
    return isNaN(n) ? 0 : n;
  }

  /**
   * "1.25 min (1:15)" for a machiningTime result in minutes, or '—' for null (blank/invalid input).
   * Switches to H:MM:SS once the total reaches an hour (e.g. "125.5 min (2:05:30)") instead of letting
   * the clock's minutes field run past 59, which a volume-mode estimate on a big job can easily hit.
   */
  function formatMachiningTime(minutes) {
    if (minutes === null) return '—';
    var totalSeconds = Math.round(minutes * 60);
    var h = Math.floor(totalSeconds / 3600);
    var m = Math.floor((totalSeconds % 3600) / 60);
    var s = totalSeconds % 60;
    var ss = (s < 10 ? '0' : '') + s;
    var clock = h > 0 ? h + ':' + (m < 10 ? '0' : '') + m + ':' + ss : m + ':' + ss;
    return minutes + ' min (' + clock + ')';
  }

  /** "Estimate Material to Remove" options per operation -- milling and turning both offer volume; only
   * milling offers area (a pocket's plan-view footprint, paired with Radial Width of Cut); only turning
   * offers length (a single straight pass has no separate footprint concept the way a milling toolpath
   * does). Drilling has the single "depth" mode, so its select is hidden and Hole Depth shown instead. */
  var QTY_MODE_OPTIONS = {
    milling: [['area', 'Area to Cut'], ['volume', 'Volume to Cut']],
    turning: [['length', 'Length of Cut'], ['volume', 'Volume to Remove']],
    drilling: [['depth', 'Hole Depth']]
  };

  /**
   * Combined milling/turning/drilling speed, feed, MRR and machining-time calculator for one unit system,
   * with an Operation select toggling fields the same way setupFeedAndChipThinning toggles its
   * chip-thinning mode. Milling and drilling both use flutes (a drill's flutes are its lips, almost always
   * 2 but editable for 3+-flute drills); turning uses Depth of Cut alone for MRR -- a single-point tool
   * removes material around the full diameter at that depth, so there is no separate radial-width
   * parameter the way there is for a partial-width milling pass, and no flutes multiplier either. Drilling
   * shows speed, drill diameter, flutes, feed and Hole Depth; Hole Depth sets machining time, not MRR. The
   * Chip Load / Feed field is shared: calc.feedRate's flutes argument is the on-screen flute count for
   * milling and drilling, or a hardcoded 1 for turning, so the same raw value serves as chip-load-per-tooth
   * or feed-per-rev depending on which it's multiplied by, matching the existing axial-chip-thinning hint
   * ("for turning set flutes to 1"). Drilling's MRR uses calc.mrrDrilling (hole cross-section * feed) --
   * not mrrTurningFn, which assumes a radial depth-of-cut geometry a drill doesn't have.
   * `speedId` differs from `prefix + '-dia'` etc. because the surface-speed field is named for its unit
   * (sfm/smm, not shared); every other field follows the plain `prefix + suffix` pattern used throughout
   * this file. `mrrScale` converts calc.mrr's (and calc.mrrDrilling's) result (cut-length units cubed per
   * minute) into the displayed unit: 1 for imperial (already in^3/min), 1/1000 for metric (mm^3/min ->
   * cm^3/min); area mode needs no such scaling since its displayed unit (in^2 / mm^2) already matches the
   * raw rate. `mrrTurningFn` is the unit-matched calc.mrrTurningImperial/Metric, used for turning only.
   * `chipDefaults` and `flutesDefaults` are each `{ milling, turning, drilling }` starting values for the
   * shared Chip Load / Feed field and the Flutes field -- a light milling finishing chip load (e.g. 0.002
   * in/tooth) is far too conservative as a turning feed-per-rev, so the field re-fills with the
   * operation-appropriate default on every Operation switch, the same refill-on-selection-change behavior
   * setupRecommendedSfm already uses for Surface Speed (a starting point, not a lock -- still a plain
   * input the user can type over). Drilling's chip-load default is deliberately omitted from
   * `chipDefaults`, falling back to milling's -- paired with a 2-flute `flutesDefaults.drilling`, that
   * reproduces the same net feed-per-rev a flute-less drilling mode used before flutes existed on screen.
   */
  function setupSpeedsFeeds(prefix, speedId, rpmFn, mrrScale, mrrTurningFn, chipDefaults, flutesDefaults) {
    var op = $(prefix + '-op'), speed = $(speedId), dia = $(prefix + '-dia'),
      flutesLabel = $(prefix + '-flutes-label'), flutes = $(prefix + '-flutes'), chip = $(prefix + '-chipload'),
      aeLabel = $(prefix + '-ae-label'), ae = $(prefix + '-ae'),
      holeDepthLabel = $(prefix + '-hole-depth-label'), holeDepth = $(prefix + '-hole-depth'),
      docLabel = $(prefix + '-doc-label'), doc = $(prefix + '-doc'),
      docMeasLabel = $(prefix + '-doc-meas-label'), docMeas = $(prefix + '-doc-meas'),
      qtyModeLabel = $(prefix + '-qty-mode-label'), qtyMode = $(prefix + '-qty-mode'),
      cutlenZLabel = $(prefix + '-cutlen-z-label'), cutlenZ = $(prefix + '-cutlen-z'),
      cutlenXLabel = $(prefix + '-cutlen-x-label'), cutlenX = $(prefix + '-cutlen-x'),
      areaLabel = $(prefix + '-area-label'), area = $(prefix + '-area'),
      volLabel = $(prefix + '-vol-label'), vol = $(prefix + '-vol'),
      rpmOut = $(prefix + '-rpm'), feedOut = $(prefix + '-feed'), mrrOut = $(prefix + '-mrr'),
      timeOut = $(prefix + '-time');

    function blank() {
      rpmOut.textContent = '—'; feedOut.textContent = '—'; mrrOut.textContent = '—'; timeOut.textContent = '—';
    }

    // Rebuilds the Estimate Material to Remove <option>s for the current operation, keeping the current
    // selection if it still applies (milling and turning both offer "volume"), else defaulting to the first
    // option. Only called when Operation changes -- rebuilding on every keystroke would reset the
    // user's chosen quantity mode while they're still typing in an unrelated field.
    function populateQtyMode() {
      var opts = QTY_MODE_OPTIONS[op.value] || QTY_MODE_OPTIONS.milling;
      var prev = qtyMode.value;
      qtyMode.innerHTML = opts.map(function (o) {
        return '<option value="' + o[0] + '">' + o[1] + '</option>';
      }).join('');
      qtyMode.value = opts.some(function (o) { return o[0] === prev; }) ? prev : opts[0][0];
    }

    function recalc() {
      var milling = op.value === 'milling';
      var turning = op.value === 'turning';
      var drilling = !milling && !turning;
      flutesLabel.hidden = !(milling || drilling);
      aeLabel.hidden = !milling;
      docMeasLabel.hidden = !turning;
      docLabel.hidden = drilling;
      qtyModeLabel.hidden = drilling;
      holeDepthLabel.hidden = !drilling;
      // The diameter field's label carries a second, drilling-only wording.
      $(prefix + '-dia-text').hidden = drilling;
      $(prefix + '-dia-drill-text').hidden = !drilling;
      $(prefix + '-hint').hidden = drilling;
      $(prefix + '-hint-drill').hidden = !drilling;

      var qty = qtyMode.value;
      cutlenZLabel.hidden = qty !== 'length';
      cutlenXLabel.hidden = qty !== 'length';
      areaLabel.hidden = qty !== 'area';
      volLabel.hidden = qty !== 'volume';

      var s = parseFloat(speed.value), d = parseFloat(dia.value), rawDepth = parseFloat(doc.value);
      var f = parseFloat(flutes.value), c = parseFloat(chip.value);
      var core = (milling || drilling) ? [s, d, f, c] : [s, d, c];
      if (core.some(isNaN) || d <= 0 || ((milling || drilling) && (!Number.isInteger(f) || f <= 0))) {
        blank();
        return;
      }

      var depth = turning && docMeas.value === 'diametric'
        ? orNull(function () { return calc.radialFromDiametric(rawDepth); })
        : rawDepth;

      var rpm = rpmFn(s, d);
      rpmOut.textContent = rpm;

      var feed, mrr, w;
      if (milling) {
        feed = calc.feedRate(rpm, c, f);
        w = parseFloat(ae.value);
        mrr = [depth, w].some(isNaN) || depth <= 0 || w <= 0
          ? null : calc.round(calc.mrr(feed, depth, w) * mrrScale, 4);
      } else if (turning) {
        feed = calc.feedRate(rpm, c, 1);
        mrr = depth === null ? null : orNull(function () { return mrrTurningFn(s, c, depth); });
      } else {
        feed = calc.feedRate(rpm, c, f);
        mrr = orNull(function () { return calc.round(calc.mrrDrilling(feed, d) * mrrScale, 4); });
      }
      feedOut.textContent = feed;
      mrrOut.textContent = mrr === null ? '—' : mrr;

      var rate, amount;
      if (qty === 'length') {
        // Z (axial, OD/ID turning) and X (radial, facing) travel both feed at the programmed rate, so
        // their times add -- equivalent to summing the two distances before dividing by one feed rate.
        // Either may be left blank/0 for a job that's only one or the other, but a negative value is
        // invalid input, not "0 doesn't apply" -- numberOrZero alone would silently sum it in and
        // understate the time (e.g. Z=4, X=-1 reading as a 3, not an error).
        rate = feed;
        var lenZ = numberOrZero(cutlenZ.value), lenX = numberOrZero(cutlenX.value);
        amount = lenZ < 0 || lenX < 0 ? NaN : lenZ + lenX;
      } else if (qty === 'depth') {
        rate = feed;
        amount = parseFloat(holeDepth.value);
      } else if (qty === 'area') {
        rate = isNaN(w) || w <= 0 ? null : calc.mrrArea(feed, w);
        amount = parseFloat(area.value);
      } else {
        rate = mrr;
        amount = parseFloat(vol.value);
      }
      var time = rate === null ? null : orNull(function () { return calc.machiningTime(amount, rate); });
      timeOut.textContent = formatMachiningTime(time);
    }

    op.addEventListener('input', function () {
      chip.value = chipDefaults[op.value] != null ? chipDefaults[op.value] : chipDefaults.milling;
      flutes.value = flutesDefaults[op.value] != null ? flutesDefaults[op.value] : flutesDefaults.milling;
      populateQtyMode();
      recalc();
    });
    [speed, dia, flutes, chip, ae, holeDepth, doc, docMeas, qtyMode,
      cutlenZ, cutlenX, area, vol].forEach(function (el) {
      el.addEventListener('input', recalc);
    });
    populateQtyMode();
    recalc();
  }

  // ------------------------------------------------------------------
  // Feed Per Tooth & Chip Thinning
  // ------------------------------------------------------------------
  /** Runs fn, returning null instead of the RangeError calc-core throws for invalid/blank input. */
  function orNull(fn) {
    try { return fn(); } catch (err) {
      if (err instanceof RangeError) return null;
      throw err;
    }
  }

  /**
   * Feed per tooth conversion with an optional chip thinning correction (none / radial / axial). The
   * factor still shows when chip thickness, RPM or flutes are blank or invalid, and each later readout
   * blanks on its own; feed per revolution only needs valid flutes, not RPM.
   */
  function setupFeedAndChipThinning(prefix) {
    var rpm = $(prefix + '-rpm'), flutes = $(prefix + '-flutes'), chip = $(prefix + '-chip'),
      mode = $(prefix + '-mode'), dia = $(prefix + '-dia'), width = $(prefix + '-ae'),
      widthUnit = $(prefix + '-ae-unit'), angle = $(prefix + '-angle'), diaLabel = $(prefix + '-dia-label'),
      widthLabel = $(prefix + '-ae-label'), widthUnitLabel = $(prefix + '-ae-unit-label'),
      angleLabel = $(prefix + '-angle-label'), radialHint = $(prefix + '-radial-hint'),
      axialHint = $(prefix + '-axial-hint'), factorOut = $(prefix + '-factor'), fptOut = $(prefix + '-fpt'),
      iprOut = $(prefix + '-ipr'), feedOut = $(prefix + '-feed');

    // Radial width as a length, whichever unit the field is in; a bad percent throws RangeError like a bad length.
    function radialWidth() {
      var v = parseFloat(width.value);
      return widthUnit.value === 'pct' ? calc.radialWidthFromStepover(parseFloat(dia.value), v) : v;
    }
    function factorFor() {
      if (mode.value === 'radial') return calc.radialChipThinningFactor(parseFloat(dia.value), radialWidth());
      if (mode.value === 'axial') return calc.axialChipThinningFactor(parseFloat(angle.value));
      return 1;
    }
    function show(el, v) { el.textContent = v === null ? '—' : v; }

    function recalc() {
      var radial = mode.value === 'radial', axial = mode.value === 'axial';
      diaLabel.hidden = !radial;
      widthLabel.hidden = !radial;
      widthUnitLabel.hidden = !radial;
      angleLabel.hidden = !axial;
      radialHint.hidden = !radial;
      axialHint.hidden = !axial;

      var factor = orNull(factorFor);
      var c = parseFloat(chip.value), r = parseFloat(rpm.value), n = parseFloat(flutes.value);
      var fpt = factor === null ? null : orNull(function () { return calc.compensatedFeedPerTooth(c, factor); });
      var ipr = fpt === null || !Number.isInteger(n) || n <= 0 ? null : calc.feedPerRev(fpt, n);
      var feed = ipr === null || !(r > 0) ? null : calc.feedRate(r, fpt, n);
      show(factorOut, factor);
      show(fptOut, fpt);
      show(iprOut, ipr);
      show(feedOut, feed);
    }

    [rpm, flutes, chip, mode, dia, width, angle].forEach(function (el) { el.addEventListener('input', recalc); });
    // Switching the width unit converts the entered number, so the same cut stays the same cut.
    widthUnit.addEventListener('input', function () {
      var d = parseFloat(dia.value), v = parseFloat(width.value);
      var converted = orNull(function () {
        return widthUnit.value === 'pct' ? calc.stepoverPercent(d, v) : calc.radialWidthFromStepover(d, v);
      });
      if (converted !== null) width.value = converted;
      recalc();
    });
    recalc();
  }

  // ------------------------------------------------------------------
  // Bolt Circle
  // ------------------------------------------------------------------
  function renderBoltCircleSvg(svg, pts, bcd) {
    var r = bcd / 2;
    var scale = 90 / Math.max(r, 0.001);
    var html = '<circle class="bc-circle" cx="0" cy="0" r="' + (r * scale).toFixed(2) + '" />';
    html += '<line class="bc-crosshair" x1="-100" y1="0" x2="100" y2="0" />';
    html += '<line class="bc-crosshair" x1="0" y1="-100" x2="0" y2="100" />';
    pts.forEach(function (p) {
      var x = p.x * scale, y = -p.y * scale; // flip Y: SVG y grows downward
      html += '<circle class="bc-hole" cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="4" />';
      html += '<text class="bc-label" x="' + (x + 6).toFixed(2) + '" y="' + (y - 6).toFixed(2) + '">' + p.index + '</text>';
    });
    svg.innerHTML = html;
  }

  function setupBoltCircle() {
    var dia = $('bc-dia'), count = $('bc-count'), start = $('bc-start'), dir = $('bc-dir'),
      tbody = document.querySelector('#bc-table tbody'), svg = $('bc-svg');
    function recalc() {
      var bcd = parseFloat(dia.value), n = parseInt(count.value, 10), s = parseFloat(start.value);
      if (isNaN(bcd) || isNaN(n) || n < 2 || isNaN(s)) { tbody.innerHTML = ''; svg.innerHTML = ''; return; }
      var pts = calc.boltCirclePoints({ bcd: bcd, count: n, startAngleDeg: s, clockwise: dir.value === 'cw' });
      tbody.innerHTML = pts.map(function (p) {
        return '<tr><td>' + p.index + '</td><td>' + p.angleFromStartDeg.toFixed(2) + '°</td>' +
          '<td class="num">' + p.x.toFixed(4) + '</td><td class="num">' + p.y.toFixed(4) + '</td></tr>';
      }).join('');
      renderBoltCircleSvg(svg, pts, bcd);
    }
    [dia, count, start, dir].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();
  }

  // ------------------------------------------------------------------
  // Right Triangle Solver
  // ------------------------------------------------------------------
  // A single scale factor maps the real a/b onto the available drawing budget (canvas size minus
  // the margin reserved for each field label) while preserving the true aspect ratio, so the
  // drawing morphs to the actual proportions instead of a fixed generic shape. The triangle plus
  // its label margins is then centered as one block within the canvas, rather than anchored to a
  // fixed corner, so leftover space (whichever dimension wasn't the binding constraint) is split
  // evenly instead of piling up on one side.
  var RT_LEFT_PAD = 20, RT_RIGHT_PAD = 90, RT_TOP_PAD = 45, RT_BOTTOM_PAD = 45;

  /** Pixel-space vertex positions for a solved (real-unit) a/b/c triangle, centered within a `width` x `height` box. */
  function rtGeometry(a, b, c, width, height) {
    var usableW = Math.max(width - RT_LEFT_PAD - RT_RIGHT_PAD, 40);
    var usableH = Math.max(height - RT_TOP_PAD - RT_BOTTOM_PAD, 40);
    // A leg can round to exactly 0 at the displayed precision even though the solver validated
    // it as positive pre-rounding (e.g. a raw 4e-7 rounds to 0.00000) -- dividing by that would
    // turn every downstream coordinate into Infinity/NaN, so floor it to a nominal positive size.
    var drawA = a > 0 ? a : 1, drawB = b > 0 ? b : 1;
    var scale = Math.min(usableW / drawB, usableH / drawA);
    var bPx = drawB * scale, aPx = drawA * scale;
    var contentW = bPx + RT_LEFT_PAD + RT_RIGHT_PAD, contentH = aPx + RT_TOP_PAD + RT_BOTTOM_PAD;
    var offsetX = Math.max((width - contentW) / 2, 0), offsetY = Math.max((height - contentH) / 2, 0);
    var originX = offsetX + RT_LEFT_PAD, originY = offsetY + RT_TOP_PAD + aPx;
    return {
      A: { x: originX, y: originY },
      C: { x: originX + bPx, y: originY },
      B: { x: originX + bPx, y: originY - aPx }
    };
  }

  /** Draws the triangle outline and the right-angle marker at C. */
  function renderRightTriangle(svg, geo, width, height) {
    var A = geo.A, B = geo.B, C = geo.C, mark = 14;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.innerHTML =
      '<polygon class="rt-triangle" points="' + A.x + ',' + A.y + ' ' + C.x + ',' + C.y + ' ' +
        B.x + ',' + B.y + '" />' +
      '<path class="rt-rightangle-mark" d="M' + (C.x - mark) + ',' + C.y + ' L' + (C.x - mark) + ',' + (C.y - mark) +
        ' L' + C.x + ',' + (C.y - mark) + '" />';
  }

  /** Positions (CSS left/top) for the 6 field overlays, derived from the same solved geometry. */
  function rtFieldStyle(geo) {
    var A = geo.A, B = geo.B, C = geo.C;
    return {
      b: { left: (A.x + C.x) / 2 - 37, top: C.y + 6 },
      a: { left: C.x + 6, top: (C.y + B.y) / 2 - 13 },
      c: { left: (A.x + B.x) / 2 - 60, top: (A.y + B.y) / 2 - 35 },
      anglea: { left: A.x + 10, top: A.y - 34 },
      angleb: { left: B.x - 62, top: B.y + 8 },
      anglec: { left: C.x - 54, top: C.y - 34 }
    };
  }

  // Diagram has 6 positions (side a/b/c, angle A/B/C) but only 4 independent quantities --
  // angle C is fixed at 90 and angle A/B are complementary (A+B=90), so the two angle fields
  // are kept mirrored (like the SFM/SMM pair in the Unit Converter) and tracked as one 'angle'
  // slot. After a solve every field holds a value (inputs *and* derived results share the same
  // 5 fields), so "which 2 fields are non-empty" can't tell knowns from stale leftovers once
  // all 5 are filled -- instead, track the 2 field keys the user most recently typed into and
  // solve from only those, treating everything else as output to overwrite.
  function setupRightTriangle() {
    var wrap = document.querySelector('#panel-righttriangle .rt-diagram-wrap');
    var svg = $('rt-svg');
    var aIn = $('rt-a'), bIn = $('rt-b'), cIn = $('rt-c'),
      angleAIn = $('rt-anglea'), angleBIn = $('rt-angleb'), angleCEl = $('rt-anglec'), errOut = $('rt-error');
    var fieldEls = { a: aIn, b: bIn, c: cIn, anglea: angleAIn, angleb: angleBIn, anglec: angleCEl };
    var editOrder = ['a', 'b']; // most-recently-edited last; matches the default seed below

    function markEdited(key) {
      var idx = editOrder.indexOf(key);
      if (idx !== -1) editOrder.splice(idx, 1);
      editOrder.push(key);
      if (editOrder.length > 2) editOrder.shift();
    }

    function redraw(a, b, c) {
      // clientWidth reads 0 while this panel is hidden (display: none) -- fall back to sane
      // defaults so the diagram still lays out until the panel becomes visible (see the nav
      // click/resize listeners below, which redraw with the real measured size). Height fills
      // whatever vertical space is left in the viewport below the diagram's top, clamped to a
      // reasonable range rather than growing unbounded.
      var width = wrap.clientWidth, height;
      if (!width) {
        width = 380;
        height = 260;
      } else {
        height = Math.max(Math.min(window.innerHeight - wrap.getBoundingClientRect().top - 40, 600), 220);
      }
      wrap.style.height = height + 'px';
      var geo = rtGeometry(a, b, c, width, height);
      renderRightTriangle(svg, geo, width, height);
      var style = rtFieldStyle(geo);
      Object.keys(style).forEach(function (key) {
        fieldEls[key].style.left = style[key].left + 'px';
        fieldEls[key].style.top = style[key].top + 'px';
      });
    }

    function recalc() {
      var values = {
        a: parseFloat(aIn.value), b: parseFloat(bIn.value), c: parseFloat(cIn.value),
        angle: parseFloat(angleAIn.value)
      };
      var known = {};
      editOrder.forEach(function (key) {
        if (isNaN(values[key])) return;
        if (key === 'angle') known.angleADeg = values[key]; else known[key] = values[key];
      });
      if (Object.keys(known).length !== 2) { errOut.textContent = ''; return; }
      try {
        var r = calc.rightTriangleSolve(known);
        errOut.textContent = '';
        // Never overwrite the field the user is actively typing into, or a live recalc mid
        // keystroke would clobber what they're typing and move their cursor.
        var focused = document.activeElement;
        if (focused !== aIn) aIn.value = r.a;
        if (focused !== bIn) bIn.value = r.b;
        if (focused !== cIn) cIn.value = r.c;
        if (focused !== angleAIn) angleAIn.value = r.angleADeg;
        if (focused !== angleBIn) angleBIn.value = r.angleBDeg;
        redraw(r.a, r.b, r.c);
      } catch (err) {
        errOut.textContent = err.message;
      }
    }

    aIn.addEventListener('input', function () { markEdited('a'); recalc(); });
    bIn.addEventListener('input', function () { markEdited('b'); recalc(); });
    cIn.addEventListener('input', function () { markEdited('c'); recalc(); });
    angleAIn.addEventListener('input', function () {
      markEdited('angle');
      var v = parseFloat(angleAIn.value);
      angleBIn.value = isNaN(v) ? '' : calc.round(90 - v, 4);
      recalc();
    });
    angleBIn.addEventListener('input', function () {
      markEdited('angle');
      var v = parseFloat(angleBIn.value);
      angleAIn.value = isNaN(v) ? '' : calc.round(90 - v, 4);
      recalc();
    });
    [aIn, bIn, cIn, angleAIn, angleBIn].forEach(function (el) {
      el.addEventListener('focus', function () { el.select(); });
    });

    // clientWidth is 0 while this panel is hidden, so the diagram drawn at page load (on
    // whichever panel starts active) uses the fallback width -- reflow with the real width
    // once this panel is actually shown, and again on any window resize while it's visible.
    var navBtn = document.querySelector('.nav-btn[data-panel="panel-righttriangle"]');
    if (navBtn) navBtn.addEventListener('click', recalc);
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(recalc, 150);
    });

    aIn.value = 3;
    bIn.value = 4;
    recalc();
  }

  // ------------------------------------------------------------------
  // True Position
  // ------------------------------------------------------------------
  function setupTruePosition() {
    var bx = $('tp-basicx'), by = $('tp-basicy'), ax = $('tp-actualx'), ay = $('tp-actualy'),
      devxOut = $('tp-devx'), devyOut = $('tp-devy'), resOut = $('tp-result');
    function recalc() {
      var vals = [bx, by, ax, ay].map(function (el) { return parseFloat(el.value); });
      if (vals.some(isNaN)) { devxOut.textContent = '—'; devyOut.textContent = '—'; resOut.textContent = '—'; return; }
      var r = calc.truePosition({ basicX: vals[0], basicY: vals[1], actualX: vals[2], actualY: vals[3] });
      devxOut.textContent = r.devX;
      devyOut.textContent = r.devY;
      resOut.textContent = r.truePosition;
    }
    [bx, by, ax, ay].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();

    var actSize = $('tp-actualsize'), mmc = $('tp-mmcsize'), featureType = $('tp-featuretype'), bonusOut = $('tp-bonus');
    function recalcBonus() {
      var a = parseFloat(actSize.value), m = parseFloat(mmc.value);
      if (isNaN(a) || isNaN(m)) { bonusOut.textContent = '—'; return; }
      bonusOut.textContent = calc.bonusTolerance(a, m, featureType.value);
    }
    [actSize, mmc, featureType].forEach(function (el) { el.addEventListener('input', recalcBonus); });
    recalcBonus();
  }

  // ------------------------------------------------------------------
  // Surface Finish
  // ------------------------------------------------------------------
  /**
   * One Surface Finish tab. A single tip-arc-plus-flanks model covers round-nose turning (angle only
   * matters once feed / 2 runs past the arc) and V-tool serrating (radius 0 = sharp point).
   */
  function setupSurfaceFinishTab(prefix, toolFinish) {
    var feed = $(prefix + '-feed'), radius = $(prefix + '-radius'), angle = $(prefix + '-angle'),
      raOut = $(prefix + '-result'), rmsOut = $(prefix + '-rms'), cuspOut = $(prefix + '-cusp');

    function recalc() {
      var f = parseFloat(feed.value), r = parseFloat(radius.value), a = parseFloat(angle.value);
      if (![f, r, a].every(Number.isFinite) || f <= 0 || r < 0 || a <= 0 || a >= 180) {
        raOut.textContent = '—';
        rmsOut.textContent = '—';
        cuspOut.textContent = '—';
        return;
      }
      var v = toolFinish(f, a, r);
      raOut.textContent = v.ra;
      rmsOut.textContent = v.rms;
      cuspOut.textContent = v.depth;
    }

    [feed, radius, angle].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();
  }

  function setupSurfaceFinish() {
    setupSurfaceFinishTab('sfin-imp', calc.toolFinishImperial);
    setupSurfaceFinishTab('sfin-met', calc.toolFinishMetric);
  }

  // ------------------------------------------------------------------
  // ISO Tolerance
  // ------------------------------------------------------------------
  function setupTolerance() {
    var nominal = $('it-nominal'), grade = $('it-grade'), iOut = $('it-i'), umOut = $('it-tol-um'), mmOut = $('it-tol-mm');
    calc.itGrades.forEach(function (g) {
      var opt = document.createElement('option');
      opt.value = g; opt.textContent = g;
      grade.appendChild(opt);
    });
    grade.value = 'IT7';
    function recalc() {
      var n = parseFloat(nominal.value);
      if (isNaN(n) || n <= 0) { iOut.textContent = '—'; umOut.textContent = '—'; mmOut.textContent = '—'; return; }
      var r = calc.isoFundamentalTolerance(n, grade.value);
      iOut.textContent = r.i;
      umOut.textContent = r.toleranceUm;
      mmOut.textContent = r.toleranceMm;
    }
    [nominal, grade].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();

    var ln = $('lim-nominal'), lu = $('lim-upper'), ll = $('lim-lower'),
      maxOut = $('lim-max'), minOut = $('lim-min'), totOut = $('lim-total');
    function recalcLimits() {
      var n = parseFloat(ln.value), u = parseFloat(lu.value), l = parseFloat(ll.value);
      if ([n, u, l].some(isNaN)) { maxOut.textContent = '—'; minOut.textContent = '—'; totOut.textContent = '—'; return; }
      var r = calc.limits({ nominal: n, upperTol: u, lowerTol: l });
      maxOut.textContent = r.maxLimit;
      minOut.textContent = r.minLimit;
      totOut.textContent = r.totalTolerance;
    }
    [ln, lu, ll].forEach(function (el) { el.addEventListener('input', recalcLimits); });
    recalcLimits();
  }

  // ------------------------------------------------------------------
  // Reference Charts
  // ------------------------------------------------------------------
  function setupCharts() {
    var filter = $('chart-filter'), tbody = document.querySelector('#chart-table tbody');
    function render() {
      var q = filter.value.trim().toLowerCase();
      var rows = calc.drillTable.filter(function (d) {
        if (!q) return true;
        return d.name.toLowerCase().indexOf(q) !== -1 || d.decimal.toFixed(4).indexOf(q) !== -1;
      });
      tbody.innerHTML = rows.map(function (d) {
        return '<tr><td>' + d.name + '</td><td class="num">' + d.decimal.toFixed(4) +
          '</td><td class="num">' + (d.decimal * 25.4).toFixed(3) + '</td></tr>';
      }).join('');
    }
    filter.addEventListener('input', render);
    render();
  }

  // ------------------------------------------------------------------
  // Break Room (hidden novelty calculators). Unlocked by typing "coffee" or "M00" outside a field.
  // See CODING_NOTES "Easter Eggs".
  // ------------------------------------------------------------------
  function setupCaffeine(joke) {
    var weight = $('br-cf-weight'), unit = $('br-cf-unit'), drink = $('br-cf-drink'), shift = $('br-cf-shift'),
      outs = { daily: $('br-cf-daily'), serving: $('br-cf-serving'), drinks: $('br-cf-drinks'),
        whole: $('br-cf-whole'), spacing: $('br-cf-spacing') },
      verdict = $('br-cf-verdict'), split = $('br-cf-split'), share = $('br-cf-share');
    fillSelect(drink, joke.caffeineDrinks);
    drink.value = 1; // the ideal Monster

    function recalc() {
      var w = parseFloat(weight.value);
      var d = joke.caffeineDrinks[+drink.value];
      var r = null;
      try {
        r = joke.caffeineBudget(unit.value === 'lb' ? joke.lbToKg(w) : w, d.mg, parseFloat(shift.value));
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
      }
      outs.daily.textContent = r ? r.dailyMg : '—';
      outs.serving.textContent = r ? r.servingMg : '—';
      outs.drinks.textContent = r ? r.drinksPerDay : '—';
      outs.whole.textContent = r ? r.wholeDrinks : '—';
      outs.spacing.textContent = r && r.hoursBetween !== null ? r.hoursBetween : '—';
      verdict.textContent = r ? r.verdict : 'Needs a weight, a drink, and a shift length.';
      split.hidden = !(r && r.splitAdvice);
      share.hidden = !(r && r.shareAdvice);
    }
    [weight, unit, drink, shift].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();
  }

  /**
   * Question-by-question walk through a decision chart (the donut and the scrap-excuse tabs share it). `cfg`:
   * { chart, prefix: element-id prefix, doneStep: label shown at an end, doneText(node): text shown there }.
   */
  function setupChartWizard(cfg) {
    var chart = cfg.chart;
    var stepEl = $(cfg.prefix + '-step'), questionEl = $(cfg.prefix + '-question'),
      choicesEl = $(cfg.prefix + '-choices'), back = $(cfg.prefix + '-back'), restart = $(cfg.prefix + '-restart');
    var path = [chart.start];
    // Re-rendering removes the focused button, so keyboard focus would fall to the page; the question takes it
    // (programmatic focus only, not a tab stop) so keyboard and screen-reader users land on the new content.
    questionEl.setAttribute('tabindex', '-1');

    function render() {
      var node = chart.nodes[path[path.length - 1]];
      var done = !!node.terminal;
      stepEl.textContent = done ? cfg.doneStep : 'Question ' + path.length;
      questionEl.textContent = done ? cfg.doneText(node) : node.q;
      choicesEl.innerHTML = '';
      node.options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', function () { path.push(opt.next); render(); questionEl.focus(); });
        choicesEl.appendChild(btn);
      });
      back.disabled = path.length === 1;
    }

    back.addEventListener('click', function () {
      if (path.length > 1) { path.pop(); render(); questionEl.focus(); }
    });
    restart.addEventListener('click', function () { path = [chart.start]; render(); questionEl.focus(); });
    render();
  }

  function setupToleranceTalk(joke) {
    var value = $('br-tol-value'), unit = $('br-tol-unit'), verdict = $('br-tol-verdict'),
      instrument = $('br-tol-instrument'), temp = $('br-tol-temp');
    function recalc() {
      var r = null;
      try {
        // the engine works in thou (0.001 in); the field is in whatever unit the print uses
        r = joke.toleranceTalk(joke.lengthToThou(parseFloat(value.value), unit.value));
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
      }
      verdict.textContent = r ? r.verdict : '—';
      instrument.textContent = r ? r.instrument : '—';
      if (!r) {
        temp.textContent = '—';
      } else if (r.degF > 500) {
        temp.textContent = 'It would take a swing of over 500 °F to use up this tolerance on a 1 in steel part. ' +
          'Temperature is not your problem.';
      } else {
        temp.textContent = 'A 1 in steel part uses up the whole tolerance with a ' + r.degF + ' °F swing.';
      }
    }
    [value, unit].forEach(function (el) { el.addEventListener('input', recalc); });
    recalc();
  }

  function setupShiftCountdown(joke) {
    var start = $('br-sh-start'), end = $('br-sh-end'), left = $('br-sh-left'), pct = $('br-sh-pct'),
      coffee = $('br-sh-coffee'), verdict = $('br-sh-verdict');
    function minutes(el) {
      var parts = el.value.split(':');
      return parts.length === 2 ? parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10) : NaN;
    }
    function clock(totalMinutes) {
      return Math.floor(totalMinutes / 60) + ' h ' + (totalMinutes % 60) + ' m';
    }
    function recalc() {
      // Wall-clock minutes: on the two daylight-saving changeover nights a shift spanning the change is an hour off.
      var now = new Date();
      var r = null;
      try {
        r = joke.shiftCountdown(now.getHours() * 60 + now.getMinutes(), minutes(start), minutes(end));
      } catch (err) {
        if (!(err instanceof RangeError)) throw err;
      }
      left.textContent = r && r.onShift ? clock(r.minutesLeft) : '—';
      pct.textContent = r && r.onShift ? r.percentDone + '%' : '—';
      coffee.textContent = r && r.onShift ? r.coffeeRefills : '—';
      if (!r) {
        verdict.textContent = 'Needs a start and an end time that are not the same.';
      } else if (r.onShift) {
        verdict.textContent = r.verdict;
      } else {
        verdict.textContent = r.verdict + ' Next shift starts in ' + clock(r.minutesUntilStart) + '.';
      }
    }
    [start, end].forEach(function (el) { el.addEventListener('input', recalc); });
    // Refresh twice a minute so the countdown keeps moving while the panel is open. The next tick is scheduled
    // first so a failure in recalc can't stop the refresh.
    (function tick() { setTimeout(tick, 30000); recalc(); })();
  }

  function setupBreakRoom() {
    var joke = window.MC.joke;
    var navItem = $('nav-breakroom'), panel = $('panel-breakroom');
    var typed = '';

    // Registered before the calculators are set up, so a failure in any of them can't stop the panel unlocking.
    document.addEventListener('keydown', function (e) {
      if (typeof e.key !== 'string' || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      var t = e.target;
      // Never listen while someone is entering values, or "coffee"/"M00" typed into a field would toggle it.
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) {
        typed = '';
        return;
      }
      if (e.key === 'Shift' || e.key === 'CapsLock') return; // capital letters shouldn't break the word
      if (e.key.length !== 1) { typed = ''; return; }        // Enter, Tab, arrows and the like end it
      typed = (typed + e.key.toLowerCase()).slice(-12);
      if (!joke.unlockMatches(typed)) return;
      typed = '';
      navItem.hidden = !navItem.hidden;
      if (!navItem.hidden) return;
      if (navItem.contains(document.activeElement)) document.activeElement.blur();
      if (panel.classList.contains('active')) document.querySelector('.nav-btn').click();
    });
    // Alt-tabbing away halfway through a word shouldn't let the rest of it count later.
    window.addEventListener('blur', function () { typed = ''; });

    setupCaffeine(joke);
    setupChartWizard({ chart: joke.donutChart, prefix: 'br-donut', doneStep: 'Every road leads here.',
      doneText: function (node) { return '\uD83C\uDF69 ' + node.q + ' \uD83C\uDF69'; } });
    setupChartWizard({ chart: joke.excuseChart, prefix: 'br-excuse', doneStep: 'Your excuse:',
      doneText: function (node) { return node.q; } });
    setupToleranceTalk(joke);
    setupShiftCountdown(joke);
  }

  // Hidden Ctrl+Alt+Shift+M easter egg — quiet, no accidental trigger, not
  // referenced anywhere in the UI. See CODING_NOTES.md "Easter Eggs".
  function setupEasterEgg() {
    var el = $('easter-egg');
    if (!el) return;
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.altKey && e.shiftKey && e.code === 'KeyM') {
        el.hidden = !el.hidden;
      } else if (e.key === 'Escape' && !el.hidden) {
        el.hidden = true;
      }
    });
    el.addEventListener('click', function () { el.hidden = true; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    setupNav();
    setupTabs();
    setupEasterEgg();
    setupUnitConverter();
    setupTapDrillImperial();
    setupTapDrillMetric();
    setupThreadUnified();
    setupThreadMetric();
    setupThreadAcme();
    setupRecommendedSfm();
    setupSpeedsFeeds('sf-imp', 'sf-imp-sfm', calc.rpmFromSfm, 1, calc.mrrTurningImperial,
      { milling: 0.002, turning: 0.007 }, { milling: 4, drilling: 2 });
    setupSpeedsFeeds('sf-met', 'sf-met-smm', calc.rpmFromSmm, 1 / 1000, calc.mrrTurningMetric,
      { milling: 0.05, turning: 0.18 }, { milling: 4, drilling: 2 });
    setupFeedAndChipThinning('sf-imp-ct');
    setupFeedAndChipThinning('sf-met-ct');
    setupBoltCircle();
    setupRightTriangle();
    setupTruePosition();
    setupSurfaceFinish();
    setupTolerance();
    setupCharts();
    setupBreakRoom();
    setupSettings();
    applyDefaultTab();
  });
})();
