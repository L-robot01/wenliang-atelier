/* 构建脚本：把 tools/src 下的模板、样式、脚本合并为根目录单文件 index.html
   用法：node tools/build.js
   产物：index.html（内部 <style> + 内联 <script>，资源全部用相对路径 ./images/...） */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const src = path.join(__dirname, 'src');

const cssFiles = ['styles/main.css', 'styles/startup.css'];
const jsFiles = [
  'scripts/data.js',
  'scripts/md.js',
  'scripts/app.js',
  'scripts/admin.js',
  'scripts/ui.js',
  'scripts/pet.js',
  'scripts/pet-rig.js',
  'scripts/vendor/three.min.js',
  'scripts/vendor/shaders/CopyShader.js',
  'scripts/vendor/shaders/LuminosityHighPassShader.js',
  'scripts/vendor/postprocessing/EffectComposer.js',
  'scripts/vendor/postprocessing/RenderPass.js',
  'scripts/vendor/postprocessing/ShaderPass.js',
  'scripts/vendor/postprocessing/UnrealBloomPass.js',
  'scripts/eye-points.js',
  'scripts/startup.js'
];

const read = function (rel) {
  return fs.readFileSync(path.join(src, rel), 'utf8').replace(/^\uFEFF/, '');
};

const css = cssFiles.map(function (f) {
  return '/* ===== ' + f + ' ===== */\n' + read(f);
}).join('\n\n');

const js = jsFiles.map(function (f) {
  return '/* ===== ' + f + ' ===== */\n' + read(f);
}).join('\n;\n');

// 防止脚本内容里出现 </script> 提前闭合标签
const safeJs = js.replace(/<\/script/gi, '<\\/script');
const safeCss = css.replace(/<\/style/gi, '<\\/style');

const tpl = read('index.template.html');
const out = tpl
  .replace('/*__CSS__*/', function () { return safeCss; })
  .replace('/*__JS__*/', function () { return safeJs; });

fs.writeFileSync(path.join(root, 'index.html'), out, 'utf8');
console.log('built index.html:', (out.length / 1024).toFixed(1) + ' KB');
