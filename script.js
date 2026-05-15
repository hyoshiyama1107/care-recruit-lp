/* =========================================================
   介護・福祉施設の採用Web改善 LP - script.js
   ※ 動きは控えめにしています。
   ※ JavaScriptが無効でもLP全体が読めるように作っています。
   ========================================================= */

(function () {
  'use strict';

  /* -------------------------------------------
     1. スクロール時のフェードイン（控えめな動き）
        - IntersectionObserver で表示領域に入った要素に
          .is-visible を付与し、軽くふわっと表示します。
  ------------------------------------------- */
  function setupFadeIn() {
    var targets = document.querySelectorAll('.section, .hero');
    if (!('IntersectionObserver' in window)) {
      // 古いブラウザは即時表示
      targets.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    targets.forEach(function (el) {
      el.classList.add('fade-in');
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -40px 0px'
    });

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }


  /* -------------------------------------------
     2. ページ内アンカーリンクのスムーススクロール調整
        - sticky ヘッダー分の余白を少し確保します。
  ------------------------------------------- */
  function setupSmoothAnchor() {
    var headerOffset = 72; // ヘッダーの高さに合わせて調整
    var anchors = document.querySelectorAll('a[href^="#"]');

    anchors.forEach(function (anchor) {
      anchor.addEventListener('click', function (event) {
        var href = anchor.getAttribute('href');
        if (!href || href === '#') return;

        var target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();
        var rect = target.getBoundingClientRect();
        var top = rect.top + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: top,
          behavior: 'smooth'
        });
      });
    });
  }


  /* -------------------------------------------
     3. お問い合わせフォームの簡易バリデーション
        - 必須項目が未入力の場合に、送信を止めます。
        - 本番ではサーバー側のチェックも必須です。
  ------------------------------------------- */
  function setupFormValidation() {
    var form = document.querySelector('.contact-form');
    if (!form) return;

    form.addEventListener('submit', function (event) {
      var requiredFields = form.querySelectorAll(
        '#facility, #name, #email'
      );
      var firstInvalid = null;

      requiredFields.forEach(function (field) {
        if (!field.value || field.value.trim() === '') {
          if (!firstInvalid) firstInvalid = field;
        }
      });

      if (firstInvalid) {
        event.preventDefault();
        firstInvalid.focus();
        alert('必須項目が未入力です。ご確認ください。');
      }
    });
  }


  /* -------------------------------------------
     初期化
  ------------------------------------------- */
  function init() {
    setupFadeIn();
    setupSmoothAnchor();
    setupFormValidation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
