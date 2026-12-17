/* دخول المعلم بحساب Google — مشترك بين لوحات المعلم
   الحماية الحقيقية في الخادم (Apps Script) الذي يتحقق من الرمز وبريد المعلم.
   هذه الواجهة تعرض زر الدخول وتضيف الرمز إلى كل طلب. */
(function () {
  'use strict';
  var CLIENT_ID = String(window.TEACHER_AUTH_CLIENT_ID || '').trim();
  var SKEY = 'teacherIdToken';
  function decode(t) {
    try { var p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(p)))); }
    catch (e) { return null; }
  }
  function valid(t) { var c = t && decode(t); return !!(c && c.exp * 1000 > Date.now() + 60000); }
  function token() { var t = ''; try { t = sessionStorage.getItem(SKEY) || ''; } catch (e) {} return valid(t) ? t : ''; }
  function save(t) { try { sessionStorage.setItem(SKEY, t); } catch (e) {} }
  function signOut() {
    try { sessionStorage.removeItem(SKEY); } catch (e) {}
    try { google.accounts.id.disableAutoSelect(); } catch (e) {}
    location.reload();
  }
  window.TeacherAuth = { token: token, signOut: signOut, enabled: !!CLIENT_ID };
  if (!CLIENT_ID) return; // لم يُفعَّل بعد: تعمل اللوحة كما كانت

  var css = '#ta-gate{position:fixed;inset:0;z-index:2147483000;background:#0f2744;display:flex;align-items:center;justify-content:center;font-family:Tahoma,Arial,sans-serif;direction:rtl}' +
    '#ta-gate .box{background:#fff;border-radius:18px;padding:32px 28px;max-width:420px;width:90%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35)}' +
    '#ta-gate h2{margin:0 0 8px;font-size:24px;color:#0f2744}#ta-gate p{margin:0 0 20px;font-size:17px;font-weight:600;color:#334}' +
    '#ta-gate .err{color:#b00020;margin-top:14px;font-weight:700;min-height:1em}#ta-btn{display:flex;justify-content:center}' +
    '#ta-out{position:fixed;bottom:12px;left:12px;z-index:2147482000;background:#0f2744;color:#fff;border:0;border-radius:10px;padding:8px 14px;font:700 14px Tahoma;cursor:pointer;opacity:.85}';
  function gate() {
    if (document.getElementById('ta-gate')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var g = document.createElement('div'); g.id = 'ta-gate';
    g.innerHTML = '<div class="box"><h2>🔒 دخول المعلم</h2><p>سجّل الدخول بحساب Google المعتمد للمتابعة</p><div id="ta-btn"></div><div class="err" id="ta-err"></div></div>';
    document.body.appendChild(g);
  }
  function open() {
    var g = document.getElementById('ta-gate'); if (g) g.remove();
    if (!document.getElementById('ta-out')) {
      var b = document.createElement('button'); b.id = 'ta-out'; b.textContent = 'تسجيل الخروج'; b.onclick = signOut; document.body.appendChild(b);
    }
    document.dispatchEvent(new CustomEvent('teacher-auth-ready'));
  }
  function onCred(r) {
    if (!r || !r.credential) return;
    save(r.credential); open();
    // تجديد تلقائي قبل انتهاء الرمز (ساعة)
    var c = decode(r.credential); var ms = c ? c.exp * 1000 - Date.now() - 5 * 60000 : 0;
    if (ms > 0) setTimeout(function () { try { google.accounts.id.prompt(); } catch (e) {} }, ms);
  }
  function init() {
    google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onCred, auto_select: true, cancel_on_tap_outside: false, use_fedcm_for_prompt: true });
    if (token()) { open(); return; }
    gate();
    google.accounts.id.renderButton(document.getElementById('ta-btn'), { theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'ar', shape: 'pill' });
    google.accounts.id.prompt();
  }
  function boot() {
    if (!token()) gate();
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
    s.onload = init;
    s.onerror = function () { var e = document.getElementById('ta-err'); if (e) e.textContent = 'تعذر تحميل خدمة Google. تحقق من الاتصال.'; };
    document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
