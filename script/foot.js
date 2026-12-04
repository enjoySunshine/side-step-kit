"use strict";
const { RenderingAudioContext } = require("../src");
function render(setup) {
  const ctx = new RenderingAudioContext({ sampleRate: 3000, numberOfChannels: 2, blockSize: 128 });
  const src = ctx.createConstantSource();
  const pan = ctx.createPanner();
  src.offset.value = 1;
  setup(ctx, pan);
  src.connect(pan);
  pan.connect(ctx.destination);
  src.start(0);
  ctx.processTo(0.05);
  const data = ctx.exportAsAudioData();
  return [data.channelData[0][0], data.channelData[1][0]];
}
function line(label, pair) {
  process.stdout.write(label + " " + pair.join(" ") + "\n");
}
line("未摆位", render(() => {}));
function place(label, pos, extra) {
  extra = extra || {};
  line(label, render((ctx, pan) => {
    ctx.listener.setPosition(0, 0, 0);
    ctx.listener.setOrientation(0, 0, -1, 0, 1, 0);
    pan.distanceModel = extra.model || "inverse";
    pan.refDistance = 1;
    pan.rolloffFactor = extra.rolloff == null ? 1 : extra.rolloff;
    if (extra.max) pan.maxDistance = extra.max;
    pan.setPosition(pos[0], pos[1], pos[2]);
  }));
}
place("右侧", [1, 0, 0]);
place("正前", [0, 0, -1]);
place("远处", [0, 0, -2]);
place("斜前", [1, 0, -1]);
place("线性", [0, 0, -2], { model: "linear", max: 5 });
place("指数", [0, 0, -2], { model: "exponential", rolloff: 2 });
