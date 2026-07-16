// ════════════════════════════════════
//  CONFIGURATION — 請修改這裡的設定
// ════════════════════════════════════
const CONFIG = {
  // Google Apps Script Web App URL（見 README.md 說明）
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbxVYokAswF9RHrE8ule9ZMJMyLJnVvM3_WQA6bG72aFFXBCy2OY1HsXgwuIA8sbDfxy/exec',
};

// ════════════════════════════════════
//  Falling Petals Animation
// ════════════════════════════════════
(function spawnPetals() {
  const colors = ['#f0d6cc', '#f5e6e0', '#e8d5b0', '#c2d8b8', '#fde8e0'];
  const container = document.getElementById('petalContainer');
  if (!container) return;

  function createPetal() {
    const p = document.createElement('div');
    p.className = 'petal';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.width  = (8 + Math.random() * 10) + 'px';
    p.style.height = (12 + Math.random() * 12) + 'px';
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    p.style.animationDuration = (6 + Math.random() * 8) + 's';
    p.style.animationDelay   = (Math.random() * 4) + 's';
    p.style.borderRadius = ['50% 50% 50% 0','50% 0 50% 50%','0 50% 50% 50%'][Math.floor(Math.random()*3)];
    p.style.opacity = '0';
    container.appendChild(p);
    setTimeout(() => p.remove(), 14000);
  }

  for (let i = 0; i < 5; i++) setTimeout(createPetal, i * 600);
  setInterval(createPetal, 1800);
})();

// ════════════════════════════════════
//  Form State
// ════════════════════════════════════
let currentPage = 1;
let attending = null;

function goPage(n) {
  // Validate before advancing
  if (n > currentPage) {
    if (!validatePage(currentPage)) return;
  }

  document.getElementById('page' + currentPage).classList.add('hidden');
  currentPage = n;
  const next = document.getElementById('page' + n);
  if (next) {
    next.classList.remove('hidden');
    next.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Update step dots
  for (let i = 1; i <= 3; i++) {
    const dot = document.getElementById('step-dot-' + i);
    if (!dot) continue;
    dot.classList.remove('active', 'done');
    if (i < n) dot.classList.add('done');
    else if (i === n) dot.classList.add('active');
  }

  if (n === 3) buildRecap();
}

function validatePage(page) {
  if (page === 1) {
    const name  = document.getElementById('f-name').value.trim();
    const phone = document.getElementById('f-phone').value.trim();
    if (!name)  { alert('請填寫姓名');   return false; }
    if (!phone) { alert('請填寫連絡電話'); return false; }
  }
  if (page === 2) {
    const radios = document.querySelectorAll('input[name="attend"]');
    const checked = [...radios].some(r => r.checked);
    if (!checked) { alert('請選擇是否出席'); return false; }
    if (attending === true) {
      const count = parseInt(document.getElementById('f-count').value);
      if (!count || count < 1) { alert('請填寫出席人數'); return false; }
    }
  }
  return true;
}

function toggleAttend(isAttending) {
  attending = isAttending;
  document.getElementById('attendCount').style.display = isAttending ? 'block' : 'none';
  document.getElementById('specialNeeds').style.display = isAttending ? 'block' : 'none';
  if (!isAttending) {
    document.getElementById('baby-chair').checked = false;
    const otherCb = document.getElementById('other-need');
    if (otherCb) otherCb.checked = false;
    const otherText = document.getElementById('other-need-text');
    if (otherText) { otherText.value = ''; otherText.disabled = true; otherText.style.opacity = '0.4'; }
  }
}

function changeCount(delta) {
  const input = document.getElementById('f-count');
  const val = parseInt(input.value) + delta;
  if (val >= 1 && val <= 10) input.value = val;
}

function buildRecap() {
  const name     = document.getElementById('f-name').value.trim();
  const phone    = document.getElementById('f-phone').value.trim();
  const email    = document.getElementById('f-email').value.trim();
  const relation = document.getElementById('f-relation').value;
  const radios   = document.querySelectorAll('input[name="attend"]');
  const attendVal = [...radios].find(r => r.checked)?.value || '—';
  const count    = attending ? document.getElementById('f-count').value : '—';

  const needsList = [];
  if (document.getElementById('baby-chair')?.checked) needsList.push('需要嬰兒椅');
  const otherCb = document.getElementById('other-need');
  if (otherCb?.checked) {
    const otherText = document.getElementById('other-need-text')?.value.trim();
    needsList.push(otherText ? '其他：' + otherText : '其他');
  }
  const needs = needsList.join('、') || '無';

  document.getElementById('recap').innerHTML = `
    <strong>確認資料</strong><br/>
    姓名：${name}　電話：${phone}<br/>
    ${email ? '信箱：' + email + '<br/>' : ''}
    ${relation ? '關係：' + relation + '<br/>' : ''}
    出席：${attendVal}　${attending ? '人數：' + count + ' 位' : ''}<br/>
    特別需求：${needs}
  `;
}

// ════════════════════════════════════
//  Submit to Google Sheets
// ════════════════════════════════════
async function submitForm() {
  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = '送出中…';

  const name     = document.getElementById('f-name').value.trim();
  const phone    = document.getElementById('f-phone').value.trim();
  const email    = document.getElementById('f-email').value.trim();
  const relation = document.getElementById('f-relation').value;
  const radios   = document.querySelectorAll('input[name="attend"]');
  const attendVal = [...radios].find(r => r.checked)?.value || '';
  const count    = attending ? document.getElementById('f-count').value : '0';
  const needsList2 = [];
  if (document.getElementById('baby-chair')?.checked) needsList2.push('需要嬰兒椅');
  const otherCb2 = document.getElementById('other-need');
  if (otherCb2?.checked) {
    const otherText2 = document.getElementById('other-need-text')?.value.trim();
    needsList2.push(otherText2 ? '其他：' + otherText2 : '其他');
  }
  const needs = needsList2.join('、') || '';
  const message  = document.getElementById('f-message').value.trim();
  const timestamp = new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' });

  const payload = { timestamp, name, phone, email, relation, attend: attendVal, count, needs, message };

  try {
    if (CONFIG.APPS_SCRIPT_URL === 'YOUR_APPS_SCRIPT_URL_HERE') {
      // Demo mode — skip actual submission
      console.log('Demo mode — payload:', payload);
      await new Promise(r => setTimeout(r, 800));
    } else {
      await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    // Show success
    document.getElementById('page3').classList.add('hidden');
    const success = document.getElementById('pageSuccess');
    success.classList.remove('hidden');
    success.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const msg = attendVal === '出席'
      ? `感謝 ${name}！我們期待在 2026年11月7日 與您相見於高雄福華大飯店 🌸`
      : `感謝 ${name} 的回覆。雖然您無法親臨現場，但我們依然感謝您的祝福 🙏`;
    document.getElementById('successMsg').textContent = msg;

    // Hide step indicator
    document.querySelector('.step-indicator').style.display = 'none';

  } catch (err) {
    console.error(err);
    alert('送出時發生錯誤，請稍後再試或直接聯繫我們。');
    btn.disabled = false;
    btn.textContent = '送出回覆 ✓';
  }
}

// ════════════════════════════════════
//  Scroll-in animation
// ════════════════════════════════════
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.detail-card, .form-card, blockquote, .address-block').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.7s ease, transform 0.7s ease';
  observer.observe(el);
});

// Toggle "其他" text input
function toggleOtherInput(checkbox) {
  const input = document.getElementById('other-need-text');
  if (!input) return;
  input.disabled = !checkbox.checked;
  input.style.opacity = checkbox.checked ? '1' : '0.4';
  if (checkbox.checked) input.focus();
  else input.value = '';
}
