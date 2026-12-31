const sharp = require("sharp");
const path = require("node:path");
const source = path.join(process.env.COMMON, 'assets');
async function cropPair(){
  const pair = [
    ['synthetic.png', 'before.png', {left:18, top:106, width:644, height:454}],
    ['source-reproduction-windows.png', 'after.png', {left:46, top:316, width:322, height:227}],
  ];
  for (let [src,out,box] of pair)
    await sharp(path.join(source,src)).extract(box).png().toFile(path.join(__dirname, 'assets',out));
}
cropPair().catch(error=>{console.error(error); process.exitCode=1});
