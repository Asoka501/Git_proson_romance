# Git_proson_romance

## 概要
Proson Romance は、ブラウザで遊べるロマンス系ゲームのプロジェクトです。

物語と選択肢を中心に、キャラクターとの関係が少しずつ変化していく体験を目指しています。現在は土台となる構成を用意した段階で、ゲーム本体はこれから作り込んでいきます。

## 公開URL
https://asoka501.github.io/Git_proson_romance/

## 構成
- Vite + TypeScript + Tailwind CSS + Lucide（標準スタック）
- `src/main.ts` が入口、`src/style.css` にスタイル、`public/` に画像などの素材を置きます
- main へマージされると GitHub Actions が自動でビルドして GitHub Pages へ公開します

## ローカル確認
    git clone https://github.com/Asoka501/Git_proson_romance.git
    cd Git_proson_romance
    npm install
    npm run dev

## 開発の進め方
- ゲーム本体は Antigravity の playground で作成し、完成したファイルをこのリポジトリへ登録・上書きしていく流れで開発します
- 変更は機能ごとに分け、ビルドが通ることを確認してから main へ反映します
- 公開は GitHub Pages で行い、公開URLが確認の主経路です
