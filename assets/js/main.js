
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const menu=$('.menu'),nav=$('nav'); if(menu&&nav)menu.onclick=()=>nav.classList.toggle('open');
function toast(t){let x=$('.toast');if(!x){x=document.createElement('div');x.className='toast';document.body.append(x)}x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2500)}
$$('[data-faq]').forEach(b=>b.onclick=()=>b.parentElement.classList.toggle('open'));
$$('[data-demo-submit]').forEach(f=>f.onsubmit=e=>{e.preventDefault();toast(f.dataset.success||'این فرم در نسخه نمایشی ثبت شد.');f.reset()});
$$('.slot').forEach(b=>b.onclick=()=>{$$('.slot').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');if($('#selected-slot'))$('#selected-slot').value=b.dataset.slot});
$$('[data-add-cart]').forEach(b=>b.onclick=()=>{let n=+(localStorage.demoCart||0)+1;localStorage.demoCart=n;$$('.cart-count').forEach(x=>x.textContent=n);toast('به سبد خرید نمایشی اضافه شد.')});
$$('.cart-count').forEach(x=>x.textContent=localStorage.demoCart||0);
const quiz=$('#quiz');if(quiz){let i=0,ans=[];const qs=[['در هفته گذشته چقدر برای فعالیت‌های روزمره تمرکز داشته‌اید؟',['به‌سختی','کمتر از معمول','تقریباً مثل همیشه','به‌خوبی']],['در موقعیت دشوار معمولاً چه می‌کنید؟',['سردرگم می‌شوم','به زمان نیاز دارم','از راهکارها استفاده می‌کنم','معمولاً مدیریت می‌کنم']],['چقدر برای نیازهای عاطفی خود وقت می‌گذارید؟',['تقریباً هیچ‌وقت','به‌ندرت','گاهی','منظم']],['وضعیت فعلی خود را چگونه ارزیابی می‌کنید؟',['دشوار','کمی دشوار','نسبتاً متعادل','خوب']]];
const render=()=>{let q=qs[i];$('#qstep').textContent=`پرسش ${i+1} از ۴` ;$('#qtitle').textContent=q[0];$('#qopts').innerHTML=q[1].map((x,j)=>`<button class="quiz-option" data-a="${j}">${x}</button>`).join('');$('#qbar').style.width=((i+1)/4*100)+'%';$$('.quiz-option').forEach(b=>b.onclick=()=>{$$('.quiz-option').forEach(x=>x.classList.remove('chosen'));b.classList.add('chosen');ans[i]=+b.dataset.a;$('#qnext').disabled=false});$('#qnext').disabled=ans[i]===undefined};
$('#qnext').onclick=()=>{if(ans[i]===undefined)return;if(i<3){i++;render()}else{$('#quiz').innerHTML=`<div class="empty"><div class="big">✦</div><h2>پرسش‌نامه نمایشی پایان یافت</h2><p>امتیاز نمونه: ${ans.reduce((a,b)=>a+b,0)} از ۱۲</p><p>این نتیجه تشخیصی نیست و پاسخ‌ها ذخیره نمی‌شوند.</p><button class="btn outline" onclick="location.reload()">شروع دوباره</button></div>`}};render()}


// Premium homepage interactions: scroll reveals, count-up statistics and local video preview.
(() => {
  const revealItems = document.querySelectorAll(
    '.home-redesign .reveal, .home-redesign .card, .home-redesign .section-head, .home-redesign .stat-card, .home-redesign .video-showcase'
  );
  revealItems.forEach((el, index) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${Math.min(index % 4, 3) * 90}ms`;
  });

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(el => revealObserver.observe(el));
  } else {
    revealItems.forEach(el => el.classList.add('is-visible'));
  }

  const counters = document.querySelectorAll('.counter[data-count]');
  const formatFa = value => new Intl.NumberFormat('fa-IR').format(value);
  const animateCounter = el => {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      el.textContent = formatFa(target) + suffix;
      return;
    }
    const duration = target > 1000 ? 2100 : 1550;
    const start = performance.now();
    const tick = now => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = Math.round(target * eased);
      el.textContent = formatFa(current) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.55 });
    counters.forEach(el => counterObserver.observe(el));
  } else {
    counters.forEach(animateCounter);
  }

  const input = document.getElementById('psychologistVideoInput');
  const video = document.getElementById('psychologistIntroVideo');
  const placeholder = document.getElementById('psychologistVideoPlaceholder');
  const hint = document.getElementById('videoUploadHint');
  let activeVideoUrl = null;
  if (input && video && placeholder) {
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!file.type.startsWith('video/')) {
        if (hint) hint.textContent = 'لطفاً یک فایل ویدئویی معتبر انتخاب کنید.';
        input.value = '';
        return;
      }
      if (activeVideoUrl) URL.revokeObjectURL(activeVideoUrl);
      activeVideoUrl = URL.createObjectURL(file);
      video.src = activeVideoUrl;
      video.hidden = false;
      placeholder.hidden = true;
      video.load();
      if (hint) hint.textContent = `ویدئو برای پیش‌نمایش محلی انتخاب شد: ${file.name} — این فایل به سرور ارسال نمی‌شود.`;
    });
    window.addEventListener('beforeunload', () => {
      if (activeVideoUrl) URL.revokeObjectURL(activeVideoUrl);
    });
  }
})();
