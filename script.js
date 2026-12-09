// Interactive FAQ accordion
document.querySelectorAll('.faq-trigger').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const item = trigger.closest('.faq-item');
    const symbol = trigger.querySelector('.faq-symbol');
    const isOpen = item.classList.toggle('is-open');
    trigger.setAttribute('aria-expanded', String(isOpen));
    symbol.textContent = isOpen ? '−' : '+';
  });
});

// Interactive phone preview composer
const composer = document.getElementById('chat-composer');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');

if (composer && chatInput && chatMessages) {
  composer.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    const msg = document.createElement('div');
    msg.className = 'msg msg-out';

    const sender = document.createElement('span');
    sender.className = 'msg-sender';
    sender.textContent = 'YOU';

    const body = document.createElement('p');
    body.className = 'msg-text';
    body.textContent = text;

    const time = document.createElement('span');
    time.className = 'msg-time';
    time.textContent = '10:44  ✓✓';

    msg.append(sender, body, time);
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    chatInput.value = '';
  });
}

// Interactive moment like button
const likeBtn = document.getElementById('like-moment');
const likeCount = document.getElementById('like-count');

if (likeBtn && likeCount) {
  likeBtn.addEventListener('click', () => {
    const liked = likeBtn.getAttribute('aria-pressed') === 'true';
    const nextLiked = !liked;
    likeBtn.setAttribute('aria-pressed', String(nextLiked));
    likeBtn.querySelector('.heart-icon').textContent = nextLiked ? '♥' : '♡';
    likeCount.textContent = nextLiked ? '9' : '8';
  });
}

// Download button feedback
const downloadBtn = document.getElementById('download-trigger');
const toast = document.getElementById('toast');
let toastTimer;

if (downloadBtn && toast) {
  downloadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    toast.textContent = 'SS chat for Android — APK & Play Store link ready soon.';
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3000);
  });
}
