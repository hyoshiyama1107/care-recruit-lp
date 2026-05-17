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
     3. お問い合わせフォームの送信処理
        - 入力された内容を Google Apps Script(GAS)のエンドポイントへ送信し、
          GAS側でスプレッドシートに記録します。
        - GAS側コードは /gas/Code.gs を参照してください。

     ▼ 設定方法
        1. gas/Code.gs の初期セットアップ手順に従ってGASをデプロイする
        2. デプロイ後に発行される「ウェブアプリURL」を
           下の GAS_ENDPOINT に貼り付ける

     ※ GAS のウェブアプリは、CORSの仕様上カスタムヘッダーを使えないため、
        Content-Type は text/plain にして JSON 文字列を body に入れて送ります。
        no-cors モードでリクエストするため、レスポンス本文は読み取れませんが、
        GAS 側には正常に届きます。
  ------------------------------------------- */

  // ▼ ここに GAS のウェブアプリURLを貼り付けてください
  //   例) https://script.google.com/macros/s/AKfycb.../exec
  var GAS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyizugENGihZCy1l6Qw9i2i1GeVUHCNPF7qn2k_rra979S6N2dRxZdzB8-9I5NwDLvB/exec';

  function setupFormSubmission() {
    var form = document.querySelector('.contact-form');
    if (!form) return;

    var submitBtn = form.querySelector('.form-submit .btn');
    var noteEl = form.querySelector('.form-note');
    var originalBtnText = submitBtn ? submitBtn.textContent : '';
    var originalNoteText = noteEl ? noteEl.textContent : '';

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      // 必須項目チェック
      var facility = form.querySelector('#facility');
      var name = form.querySelector('#name');
      var email = form.querySelector('#email');
      var message = form.querySelector('#message');

      var firstInvalid = null;
      [facility, name, email, message].forEach(function (field) {
        if (!field || !field.value || field.value.trim() === '') {
          if (!firstInvalid) firstInvalid = field;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        alert('必須項目が未入力です。ご確認ください。');
        return;
      }

      // 簡易メール形式チェック
      var emailValue = email.value.trim();
      var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(emailValue)) {
        email.focus();
        alert('メールアドレスの形式をご確認ください。');
        return;
      }

      // 個人情報の取り扱いに同意（必須）
      var privacyConsentField = form.querySelector('#privacyConsent');
      if (!privacyConsentField || !privacyConsentField.checked) {
        if (privacyConsentField) privacyConsentField.focus();
        alert('個人情報の取り扱いへの同意にチェックを入れてください。');
        return;
      }
      var privacyConsentValue = privacyConsentField.checked ? '同意済み' : '未同意';

      // 送信先未設定の場合
      if (!GAS_ENDPOINT) {
        alert('お問い合わせの送信先がまだ設定されていません。\nお手数ですが、しばらくお待ちください。');
        return;
      }

      // 「気になっていること」のチェック値を配列で取得
      var concernNodes = form.querySelectorAll('input[name="concern"]:checked');
      var concerns = [];
      concernNodes.forEach(function (cb) {
        concerns.push(cb.value);
      });

      // 送信ペイロード
      var payload = {
        facility: facility.value.trim(),
        name: name.value.trim(),
        email: emailValue,
        url: (form.querySelector('#url') || {}).value
              ? form.querySelector('#url').value.trim()
              : '',
        concerns: concerns,
        message: (form.querySelector('#message') || {}).value
              ? form.querySelector('#message').value.trim()
              : '',
        privacyConsent: privacyConsentValue,
        submittedAt: new Date().toISOString()
      };

      // UIを「送信中」状態に
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '送信中…';
      }
      if (noteEl) {
        noteEl.textContent = '送信中です。少しお待ちください。';
      }

      // GASに送信（no-corsモード：レスポンスは読めないが書き込みは成功する）
      fetch(GAS_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      })
        .then(function () {
          // 送信完了UI
          form.reset();
          if (submitBtn) {
            submitBtn.textContent = '送信しました';
          }
          if (noteEl) {
            noteEl.textContent = 'ありがとうございました。2〜3営業日以内にご返信いたします。';
          }
          alert('お問い合わせを送信しました。\nありがとうございました。');
        })
        .catch(function (err) {
          // ネットワークエラー等
          console.error('Form submission error:', err);
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
          }
          if (noteEl) {
            noteEl.textContent = '送信に失敗しました。お手数ですが時間を置いて再度お試しください。';
          }
          alert('送信に失敗しました。\n通信状況をご確認のうえ、再度お試しください。');
        });
    });
  }


  /* -------------------------------------------
     初期化
  ------------------------------------------- */
  function init() {
    setupFadeIn();
    setupSmoothAnchor();
    setupFormSubmission();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
