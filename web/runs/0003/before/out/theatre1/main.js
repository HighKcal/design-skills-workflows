(() => {
  const data = window.ARTICLE_DATA;
  const byId = id => document.getElementById(id);
  const opening = data.rehearsal.find(row => row.lampToScreenCm === data.openingDistanceCm);
  const maxHeight = Math.max(...data.rehearsal.flatMap(row => Object.values(row.shadowHeightCm)));
  const stageHeight = 326;
  const toPixels = cm => cm * stageHeight / maxHeight;

  document.querySelectorAll("[data-copy]").forEach(node => {
    node.textContent = data[node.dataset.copy];
  });
  const [heading, closing] = data.closing.split("? ");
  byId("behind-title").textContent = heading + "?";
  const trueSizes = data.puppets.map(puppet => puppet.name + " " + puppet.heightCm + "cm");
  byId("real-height").textContent = "인형의 실제 키는 " + trueSizes.join(", ") + "예요.";
  byId("closing").textContent = closing;
  const aloud = {
    rabbit: "오늘 밤 거인은 토끼예요!",
    "rabbit,cat": "토끼와 고양이가 함께 거인이에요!",
    "cat,chick": "고양이와 병아리가 함께 거인이에요!",
    chick: "오늘 밤 거인은 병아리예요!"
  };

  // 각 인형과 막대는 모든 장면에서 같은 축척, 같은 자리로 그린다.
  for (const [index, puppet] of data.puppets.entries()) {
    const {id, name} = puppet;
    const first = opening.shadowHeightCm[id];
    byId("actors").insertAdjacentHTML("beforeend", `
      <g transform="translate(${201 + index * 231} 449)">
        <use id="${id}-figure" href="#${id}" class="figure"/>
        <use id="${id}-crown" href="#crown" class="figure"/>
      </g>`);
    byId("heights").insertAdjacentHTML("beforeend", `
      <div class="measurements">
        <div class="height">${name} <strong><span id="${id}-height"></span><small>cm</small></strong></div>
        <div class="bar" aria-hidden="true">
          <i style="width:${100 * first / maxHeight}%"></i><i id="${id}-growth"></i>
        </div>
        <div class="growth">
          <span><span class="sr">처음 키 </span>${first}cm</span>
          <span><span class="sr">자란 만큼 </span><strong id="${id}-plus"></strong></span>
        </div>
      </div>`);
  }

  const chick = data.puppets.find(puppet => puppet.id === "chick");
  function drawProfile(distance, shadow) {
    const screen = 76;
    const floor = 205;
    const scale = 5;
    const lamp = screen + distance * scale;
    const top = floor - scale * shadow;
    const position = screen + scale * chick.distanceFromScreenCm;
    byId("profile-puppet").setAttribute("transform", `translate(${position} ${floor}) scale(${scale * chick.heightCm / 100})`);
    byId("light-ray").setAttribute("d", `M${screen} ${top}L${lamp} ${floor}H${screen}Z`);
    byId("profile-shadow").setAttribute("transform", `translate(${screen} ${floor}) scale(${scale * shadow / 100})`);
    byId("lamp").setAttribute("transform", `translate(${lamp} ${floor})`);
    byId("lamp-label").setAttribute("x", lamp + 14);
    byId("guide").setAttribute("d", `M88 22H76V${top - 3}`);
    byId("shadow-label").textContent = `그림자 ${shadow}cm`;
    byId("profile-caption").textContent = `막과 조명 사이가 ${distance}cm일 때의 옆모습`;
    byId("profile-desc").textContent = `막에서 ${chick.distanceFromScreenCm}cm 떨어진 병아리 인형의 키는 ${chick.heightCm}cm예요. 조명을 막에서 ${distance}cm 떨어진 자리에 놓으면 그림자 키는 ${shadow}cm가 돼요.`;
  }

  function show(scene) {
    const { lampToScreenCm: distance, shadowHeightCm: heights } = scene;
    const highest = Math.max(...Object.values(heights));
    const tallest = [];
    const descriptions = [];
    for (const {id, name} of data.puppets) {
      const current = heights[id];
      const first = opening.shadowHeightCm[id];
      const growth = current - first;
      const height = toPixels(current);
      const crown = byId(id + "-crown");
      byId(id + "-figure").setAttribute("transform", `scale(${height / 100})`);
      crown.setAttribute("visibility", current === highest ? "visible" : "hidden");
      crown.setAttribute("transform", `translate(0 ${-height - 9})`);
      if (current === highest) tallest.push(id);

      byId(id + "-height").textContent = current;
      byId(id + "-plus").textContent = `+${growth}cm`;
      byId(id + "-growth").style.width = `${100 * growth / maxHeight}%`;
      descriptions.push(`${name} ${current}cm, 처음 ${first}cm에서 ${growth ? growth + "cm 자람" : "그대로"}`);
    }
    const summary = `조명과 막 사이 거리 ${distance}cm. ${descriptions.join(". ")}.`;
    byId("verdict").textContent = aloud[tallest.join(",")];
    byId("details").textContent = " " + summary;
    byId("scene-desc").textContent = summary + " " + byId("verdict").textContent;
    drawProfile(distance, heights.chick);
  }

  for (const scene of data.rehearsal) {
    const label = document.createElement("label");
    const cm = scene.lampToScreenCm;
    label.innerHTML = `
      <input type="radio" name="distance" value="${cm}" autocomplete="off">
      <span>${cm}<small>cm</small></span>`;
    const input = label.querySelector("input");
    input.checked = scene === opening;
    input.addEventListener("change", () => {
      if (input.checked) show(scene);
    });
    byId("choices").append(label);
  }
  show(opening);
})();
