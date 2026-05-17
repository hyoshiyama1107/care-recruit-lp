/**
 * ============================================================
 *  介護・福祉施設の採用Web改善LP - 無料Web診断フォーム受信用
 * ============================================================
 *
 * このスクリプトは、LP（index.html）の問い合わせフォームから送られて
 * きた内容を、指定の Google スプレッドシートに1行ずつ追記します。
 *
 * ------------------------------------------------------------
 *  ▼ 初期セットアップ手順（一度だけ実行）
 * ------------------------------------------------------------
 *
 *  1. Googleドライブで新しいスプレッドシートを作成する
 *     例) 「採用Web改善LP - お問い合わせ一覧」
 *
 *  2. スプレッドシートのURLから ID を取得する
 *     URL の形：
 *       https://docs.google.com/spreadsheets/d/【ここがID】/edit
 *     ID 部分をコピー
 *
 *  3. 下の SHEET_ID にその ID を貼り付ける
 *     SHEET_NAME はシートのタブ名（デフォルトは「シート1」）
 *
 *  4. スプレッドシートのメニュー：拡張機能 > Apps Script を開く
 *
 *  5. 「コード.gs」の中身をすべて消して、このファイルの内容を貼り付ける
 *
 *  6. プロジェクトを保存（フロッピーアイコン or Ctrl+S）
 *
 *  7. 右上の「デプロイ」→「新しいデプロイ」
 *     - 種類：ウェブアプリ
 *     - 説明：任意（例「採用Web改善LP フォーム v1」）
 *     - 次のユーザーとして実行：自分
 *     - アクセスできるユーザー：全員
 *     →「デプロイ」を押す
 *
 *  8. 初回は権限の確認画面が出ます。
 *     「許可を確認」→ ご自身のGoogleアカウントを選択 →
 *     「詳細」→「（プロジェクト名）に移動」→「許可」
 *
 *  9. デプロイ完了画面に表示される「ウェブアプリ」のURLをコピー
 *     例) https://script.google.com/macros/s/AKfycb.../exec
 *
 *  10. LP側の script.js を開き、GAS_ENDPOINT に貼り付ける
 *
 *  11. LPからフォーム送信して、スプレッドシートに行が追加されれば成功
 *
 * ------------------------------------------------------------
 *  ▼ 動作テスト方法（デプロイ後）
 * ------------------------------------------------------------
 *
 *  - Apps Script エディタの関数選択で「testAppendRow」を選び、
 *    実行ボタンを押すと、ダミーデータが書き込まれます。
 *
 * ------------------------------------------------------------
 *  ▼ コードを書き換えてデプロイし直す時の注意
 * ------------------------------------------------------------
 *
 *  - 既存のデプロイを編集して新しいバージョンを発行してください。
 *    （新規デプロイすると URL が変わってしまいます）
 *  - 「デプロイ」→「デプロイを管理」→ 鉛筆アイコン →
 *    バージョン：「新バージョン」→ デプロイ
 */


// ============================================================
//  ▼ 設定（ご自身の環境に合わせて変更してください）
// ============================================================
const SHEET_ID = '1IVPlQGFLkTGZTZQk5dTk2ocB9RlTFrKirPX3TLAXlgI';            // スプレッドシートID（必須）
const SHEET_NAME = 'お問い合わせ';   // シート名（タブ名）
// ============================================================


/**
 * POSTリクエストを受け取る（LPのフォームから呼ばれるエントリポイント）
 */
function doPost(e) {
  try {
    // フロントからは text/plain で JSON 文字列が送られてくる
    let data = {};
    if (e && e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    }

    if (!SHEET_ID) {
      throw new Error('SHEET_ID が設定されていません。Code.gs を確認してください。');
    }

    // スプレッドシートを開く
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    // ヘッダー行が無ければ作る
    ensureHeader(sheet);

    // 受信日時（日本時間）
    const now = new Date();
    const ts = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');

    // 「気になっていること」（複数チェックを1セルにまとめる）
    const concerns = Array.isArray(data.concerns) ? data.concerns.join(' / ') : '';

    // 個人情報の取り扱い同意
    // - フロントから '同意済み' / '未同意' の文字列で送られてくる想定。
    // - 何も送られてこなかった場合（古いキャッシュ等で privacyConsent フィールド自体が
    //   ペイロードに含まれない場合）は「未取得」と記録して、原因切り分けしやすくする。
    var privacyConsent = data.privacyConsent || '未取得';

    // 1行追加（列の順序は ensureHeader と必ず一致させる）
    sheet.appendRow([
      ts,
      String(data.facility || ''),
      String(data.name || ''),
      String(data.email || ''),
      String(data.url || ''),
      concerns,
      String(data.message || ''),
      privacyConsent
    ]);

    return jsonResponse({ status: 'success' });

  } catch (err) {
    // エラーは Apps Script のログに残しつつ、JSON で返す
    console.error(err);
    return jsonResponse({ status: 'error', message: String(err) });
  }
}


/**
 * GETリクエスト（疎通確認用）
 * ブラウザでウェブアプリURLを直接開いた時に表示される
 */
function doGet(e) {
  return jsonResponse({
    status: 'ok',
    message: 'GAS endpoint is alive.',
    time: new Date().toISOString()
  });
}


/**
 * 1行目（ヘッダー）が無ければ作成し、見た目を整える
 */
function ensureHeader(sheet) {
  if (sheet.getLastRow() > 0) return;

  const header = [
    '受信日時',
    '施設名',
    'ご担当者名',
    'メールアドレス',
    '現在のホームページURL',
    '気になっていること',
    '相談したい内容',
    '個人情報同意'
  ];
  sheet.appendRow(header);

  // 見た目調整
  const headerRange = sheet.getRange(1, 1, 1, header.length);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#E6F0EA');
  sheet.setFrozenRows(1);

  // 列幅をざっくり設定
  sheet.setColumnWidth(1, 160); // 受信日時
  sheet.setColumnWidth(2, 200); // 施設名
  sheet.setColumnWidth(3, 140); // ご担当者名
  sheet.setColumnWidth(4, 220); // メールアドレス
  sheet.setColumnWidth(5, 260); // ホームページURL
  sheet.setColumnWidth(6, 260); // 気になっていること
  sheet.setColumnWidth(7, 360); // 相談したい内容
  sheet.setColumnWidth(8, 160); // 個人情報の取り扱い同意
}


/**
 * JSON 形式のレスポンスを返すヘルパー
 */
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}


/**
 * 動作テスト用：Apps Scriptエディタから直接実行できる
 * 関数選択ドロップダウンで「testAppendRow」を選び、実行ボタンを押す
 */
function testAppendRow() {
  const dummy = {
    postData: {
      contents: JSON.stringify({
        facility: 'テスト介護施設',
        name: '山田 太郎',
        email: 'test@example.com',
        url: 'https://example.com',
        concerns: ['採用ページを整えたい', 'スマホで見づらい'],
        message: 'これはテスト送信です。実際のお問い合わせではありません。',
        privacyConsent: '同意済み'
      })
    }
  };
  const res = doPost(dummy);
  console.log(res.getContent());
}
